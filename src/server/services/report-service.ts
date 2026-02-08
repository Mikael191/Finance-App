import { endOfMonth, startOfMonth, subMonths } from "date-fns";
import { ReportRepository } from "@/server/repositories/report-repository";
import { prisma } from "@/lib/db";

export class ReportService {
  static async summary(workspaceId: string, from?: Date, to?: Date) {
    const now = new Date();
    const start = from ?? startOfMonth(subMonths(now, 5));
    const end = to ?? endOfMonth(now);

    const summary = await ReportRepository.summary(workspaceId, start, end);

    const [categoryDetails, accountDetails] = await Promise.all([
      prisma.category.findMany({
        where: {
          workspaceId,
          id: {
            in: summary.byCategory
              .map((category) => category.categoryId)
              .filter((value): value is string => Boolean(value)),
          },
        },
      }),
      prisma.account.findMany({
        where: {
          workspaceId,
          id: {
            in: summary.byAccount.map((account) => account.accountId),
          },
        },
      }),
    ]);

    const byCategory = summary.byCategory
      .map((item) => {
        const category = categoryDetails.find((detail) => detail.id === item.categoryId);
        return {
          categoryId: item.categoryId,
          categoryName: category?.name ?? "Sem categoria",
          amount: Number(item._sum.amount ?? 0),
        };
      })
      .sort((a, b) => b.amount - a.amount);

    const byAccount = summary.byAccount
      .map((item) => {
        const account = accountDetails.find((detail) => detail.id === item.accountId);
        return {
          accountId: item.accountId,
          accountName: account?.name ?? "Conta removida",
          amount: Number(item._sum.amount ?? 0),
        };
      })
      .sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));

    const netCashFlow = summary.income - summary.expense;

    const top5 = byCategory.slice(0, 5);
    const anomalies = byCategory.filter((item) => item.amount > summary.expense * 0.2);

    return {
      range: { start, end },
      kpis: {
        income: summary.income,
        expense: summary.expense,
        netCashFlow,
      },
      charts: {
        byCategory,
        byAccount,
        monthlyTrend: summary.monthlyTrend,
      },
      insights: {
        top5Expenses: top5,
        anomalies,
      },
    };
  }
}
