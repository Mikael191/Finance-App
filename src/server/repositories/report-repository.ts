import { prisma } from "@/lib/db";
import { TransactionType } from "@prisma/client";

export class ReportRepository {
  static async summary(workspaceId: string, start: Date, end: Date) {
    const [incomeAgg, expenseAgg, byCategory, byAccount, monthlyTrend] = await Promise.all([
      prisma.transaction.aggregate({
        where: {
          workspaceId,
          type: TransactionType.INCOME,
          occurredAt: { gte: start, lte: end },
          deletedAt: null,
        },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: {
          workspaceId,
          type: TransactionType.EXPENSE,
          occurredAt: { gte: start, lte: end },
          deletedAt: null,
        },
        _sum: { amount: true },
      }),
      prisma.transaction.groupBy({
        by: ["categoryId"],
        where: {
          workspaceId,
          occurredAt: { gte: start, lte: end },
          type: TransactionType.EXPENSE,
          deletedAt: null,
        },
        _sum: { amount: true },
      }),
      prisma.transaction.groupBy({
        by: ["accountId"],
        where: {
          workspaceId,
          occurredAt: { gte: start, lte: end },
          deletedAt: null,
        },
        _sum: { amount: true },
      }),
      prisma.$queryRaw<Array<{ month: string; income: number; expense: number }>>`
        SELECT to_char(date_trunc('month', "occurredAt"), 'YYYY-MM') AS month,
               SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END)::float AS income,
               SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END)::float AS expense
        FROM "Transaction"
        WHERE "workspaceId" = ${workspaceId}
          AND "deletedAt" IS NULL
          AND "occurredAt" BETWEEN ${start} AND ${end}
        GROUP BY 1
        ORDER BY 1 ASC
      `,
    ]);

    return {
      income: Number(incomeAgg._sum.amount ?? 0),
      expense: Number(expenseAgg._sum.amount ?? 0),
      byCategory,
      byAccount,
      monthlyTrend,
    };
  }
}

