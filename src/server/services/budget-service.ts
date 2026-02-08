import { Prisma, TransactionType } from "@prisma/client";
import { endOfMonth, startOfMonth } from "date-fns";
import { prisma } from "@/lib/db";
import { enqueueBudgetAlert } from "@/lib/queue";
import { createAuditLog } from "@/lib/audit";
import { BudgetRepository } from "@/server/repositories/budget-repository";
import { budgetCreateSchema } from "@/server/schemas/budget";
import { z } from "zod";

export class BudgetService {
  static async list(workspaceId: string) {
    const budgets = await BudgetRepository.findMany(workspaceId);

    const enriched = await Promise.all(
      budgets.map(async (budget) => {
        const start = startOfMonth(new Date(budget.year, budget.month - 1, 1));
        const end = endOfMonth(start);

        const txGrouped = await prisma.transaction.groupBy({
          by: ["categoryId"],
          where: {
            workspaceId,
            type: TransactionType.EXPENSE,
            occurredAt: { gte: start, lte: end },
            deletedAt: null,
            categoryId: { not: null },
          },
          _sum: {
            amount: true,
          },
        });

        const items = budget.items.map((item) => {
          const spent = Number(txGrouped.find((tx) => tx.categoryId === item.categoryId)?._sum.amount ?? 0);
          const limit = Number(item.limitAmount);
          const ratio = limit > 0 ? spent / limit : 0;

          return {
            ...item,
            spent,
            ratio,
          };
        });

        return {
          ...budget,
          items,
        };
      }),
    );

    return enriched;
  }

  static async create(workspaceId: string, userId: string, rawInput: z.infer<typeof budgetCreateSchema>) {
    const input = budgetCreateSchema.parse(rawInput);

    const budget = await BudgetRepository.create({
      workspace: {
        connect: {
          id: workspaceId,
        },
      },
      month: input.month,
      year: input.year,
      name: input.name,
      carryOver: input.carryOver,
      items: {
        create: input.items.map((item) => ({
          categoryId: item.categoryId,
          limitAmount: new Prisma.Decimal(item.limitAmount),
        })),
      },
    });

    await createAuditLog({
      workspaceId,
      actorId: userId,
      action: "budget.create",
      entityType: "Budget",
      entityId: budget.id,
      metadata: input,
    });

    return budget;
  }

  static async evaluateThresholds(workspaceId: string) {
    const budgets = await this.list(workspaceId);

    for (const budget of budgets) {
      for (const item of budget.items) {
        if (item.ratio >= 1 || item.ratio >= 0.8) {
          const memberships = await prisma.membership.findMany({
            where: {
              workspaceId,
            },
            select: { userId: true },
          });

          await Promise.all(
            memberships.map((member) =>
              enqueueBudgetAlert({
                workspaceId,
                userId: member.userId,
                budgetItemId: item.id,
                ratio: item.ratio,
              }),
            ),
          );
        }
      }
    }
  }
}
