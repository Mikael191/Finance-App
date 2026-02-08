import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export class BudgetRepository {
  static findMany(workspaceId: string) {
    return prisma.budget.findMany({
      where: { workspaceId },
      include: {
        items: {
          include: {
            category: true,
          },
        },
      },
      orderBy: [{ year: "desc" }, { month: "desc" }],
    });
  }

  static create(data: Prisma.BudgetCreateInput) {
    return prisma.budget.create({
      data,
      include: {
        items: true,
      },
    });
  }
}

