import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/problem";
import { createAuditLog } from "@/lib/audit";
import { AccountRepository } from "@/server/repositories/account-repository";
import { accountCreateSchema, accountUpdateSchema } from "@/server/schemas/account";
import { z } from "zod";

export class AccountService {
  static async list(workspaceId: string, search?: string) {
    return AccountRepository.findMany(workspaceId, {
      where: search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { institutionName: { contains: search, mode: "insensitive" } },
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      include: {
        balanceSnapshots: {
          orderBy: { snapshotAt: "desc" },
          take: 1,
        },
      },
    });
  }

  static async getById(workspaceId: string, id: string) {
    const account = await prisma.account.findFirst({
      where: {
        workspaceId,
        id,
        deletedAt: null,
      },
      include: {
        balanceSnapshots: {
          orderBy: { snapshotAt: "desc" },
          take: 30,
        },
        transactions: {
          where: {
            deletedAt: null,
          },
          orderBy: { occurredAt: "desc" },
          take: 30,
        },
      },
    });

    if (!account) {
      throw new ApiError({
        status: 404,
        title: "Account not found",
      });
    }

    return account;
  }

  static async create(
    workspaceId: string,
    userId: string,
    input: z.infer<typeof accountCreateSchema>,
    metadata?: { ipAddress?: string | null; userAgent?: string | null },
  ) {
    const account = await prisma.$transaction(async (tx) => {
      const created = await tx.account.create({
        data: {
          workspaceId,
          name: input.name,
          type: input.type,
          currency: input.currency,
          initialBalance: new Prisma.Decimal(input.initialBalance),
          currentBalance: new Prisma.Decimal(input.initialBalance),
          creditLimit: input.creditLimit ? new Prisma.Decimal(input.creditLimit) : null,
          institutionName: input.institutionName,
          maskedNumber: input.maskedNumber,
          note: input.note,
        },
      });

      await tx.accountBalanceSnapshot.create({
        data: {
          workspaceId,
          accountId: created.id,
          balance: new Prisma.Decimal(input.initialBalance),
          snapshotAt: new Date(),
          note: "Saldo inicial",
        },
      });

      return created;
    });

    await createAuditLog({
      workspaceId,
      actorId: userId,
      action: "account.create",
      entityType: "Account",
      entityId: account.id,
      metadata: input,
      ipAddress: metadata?.ipAddress,
      userAgent: metadata?.userAgent,
    });

    return account;
  }

  static async update(
    workspaceId: string,
    userId: string,
    id: string,
    input: z.infer<typeof accountUpdateSchema>,
    metadata?: { ipAddress?: string | null; userAgent?: string | null },
  ) {
    const account = await AccountRepository.findById(workspaceId, id);
    if (!account) {
      throw new ApiError({
        status: 404,
        title: "Account not found",
      });
    }

    const updated = await AccountRepository.update(id, {
      ...input,
      creditLimit: input.creditLimit !== undefined ? new Prisma.Decimal(input.creditLimit) : undefined,
    });

    await createAuditLog({
      workspaceId,
      actorId: userId,
      action: "account.update",
      entityType: "Account",
      entityId: id,
      metadata: input,
      ipAddress: metadata?.ipAddress,
      userAgent: metadata?.userAgent,
    });

    return updated;
  }

  static async remove(
    workspaceId: string,
    userId: string,
    id: string,
    metadata?: { ipAddress?: string | null; userAgent?: string | null },
  ) {
    const account = await AccountRepository.findById(workspaceId, id);
    if (!account) {
      throw new ApiError({
        status: 404,
        title: "Account not found",
      });
    }

    await AccountRepository.softDelete(id);

    await createAuditLog({
      workspaceId,
      actorId: userId,
      action: "account.delete",
      entityType: "Account",
      entityId: id,
      ipAddress: metadata?.ipAddress,
      userAgent: metadata?.userAgent,
    });
  }
}

