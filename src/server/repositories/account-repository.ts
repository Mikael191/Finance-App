import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export class AccountRepository {
  static findMany(workspaceId: string, args: Prisma.AccountFindManyArgs = {}) {
    return prisma.account.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        ...(args.where ?? {}),
      },
      ...args,
    });
  }

  static findById(workspaceId: string, id: string) {
    return prisma.account.findFirst({
      where: {
        id,
        workspaceId,
        deletedAt: null,
      },
    });
  }

  static create(data: Prisma.AccountCreateInput) {
    return prisma.account.create({ data });
  }

  static update(id: string, data: Prisma.AccountUpdateInput) {
    return prisma.account.update({
      where: { id },
      data,
    });
  }

  static softDelete(id: string) {
    return prisma.account.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}

