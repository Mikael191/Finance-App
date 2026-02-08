import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export class TransactionRepository {
  static findMany(workspaceId: string, args: Prisma.TransactionFindManyArgs = {}) {
    return prisma.transaction.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        ...(args.where ?? {}),
      },
      ...args,
    });
  }

  static count(workspaceId: string, where: Prisma.TransactionWhereInput = {}) {
    return prisma.transaction.count({
      where: {
        workspaceId,
        deletedAt: null,
        ...where,
      },
    });
  }

  static findById(workspaceId: string, id: string) {
    return prisma.transaction.findFirst({
      where: {
        id,
        workspaceId,
        deletedAt: null,
      },
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
        attachments: true,
      },
    });
  }

  static create(data: Prisma.TransactionCreateInput) {
    return prisma.transaction.create({
      data,
      include: {
        tags: true,
      },
    });
  }

  static update(id: string, data: Prisma.TransactionUpdateInput) {
    return prisma.transaction.update({
      where: { id },
      data,
    });
  }

  static softDelete(id: string) {
    return prisma.transaction.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}

