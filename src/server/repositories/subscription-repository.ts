import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export class SubscriptionRepository {
  static findMany(workspaceId: string) {
    return prisma.subscription.findMany({
      where: {
        workspaceId,
        deletedAt: null,
      },
      include: {
        account: true,
        category: true,
      },
      orderBy: { nextDueDate: "asc" },
    });
  }

  static create(data: Prisma.SubscriptionCreateInput) {
    return prisma.subscription.create({ data });
  }

  static update(id: string, data: Prisma.SubscriptionUpdateInput) {
    return prisma.subscription.update({ where: { id }, data });
  }
}

