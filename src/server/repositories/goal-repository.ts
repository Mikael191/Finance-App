import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export class GoalRepository {
  static findMany(workspaceId: string) {
    return prisma.goal.findMany({
      where: {
        workspaceId,
        deletedAt: null,
      },
      include: {
        contributions: {
          orderBy: { contributedAt: "desc" },
          take: 5,
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  static create(data: Prisma.GoalCreateInput) {
    return prisma.goal.create({ data });
  }

  static addContribution(data: Prisma.GoalContributionCreateInput) {
    return prisma.goalContribution.create({ data });
  }
}

