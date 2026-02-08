"use client";

import { useMemo } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageShell } from "@/components/layout/page-shell";
import { useApiQuery } from "@/hooks/use-api";
import { formatCurrency } from "@/lib/utils";

const colors = ["#10b981", "#0ea5e9", "#f59e0b", "#ef4444", "#8b5cf6", "#14b8a6"];

type SummaryResponse = {
  kpis: {
    income: number;
    expense: number;
    netCashFlow: number;
  };
  charts: {
    byCategory: { categoryName: string; amount: number }[];
    monthlyTrend: { month: string; income: number; expense: number }[];
  };
  insights: {
    top5Expenses: { categoryName: string; amount: number }[];
  };
};

export function DashboardPage() {
  const summaryQuery = useApiQuery<SummaryResponse>(
    ["reports", "summary"],
    "/api/v1/workspaces/current/reports/summary",
  );

  const summary = summaryQuery.data;

  const donutData = useMemo(
    () => summary?.charts.byCategory.slice(0, 6) ?? [],
    [summary?.charts.byCategory],
  );

  return (
    <PageShell
      title="Dashboard"
      description="KPIs de saldo, fluxo de caixa, tendência de gastos e insights por categoria."
    >
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Receitas</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold text-emerald-600">
            {formatCurrency(summary?.kpis.income ?? 0)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Despesas</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold text-rose-600">
            {formatCurrency(summary?.kpis.expense ?? 0)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Fluxo líquido</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">
            {formatCurrency(summary?.kpis.netCashFlow ?? 0)}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Gastos por categoria</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="amount"
                  nameKey="categoryName"
                  innerRadius={70}
                  outerRadius={110}
                >
                  {donutData.map((entry, index) => (
                    <Cell key={entry.categoryName} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => formatCurrency(value)} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tendência mensal</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={summary?.charts.monthlyTrend ?? []}>
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value: number) => formatCurrency(value)} />
                <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} />
                <Line type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Insights</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-inside list-decimal space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {summary?.insights.top5Expenses.map((item) => (
              <li key={item.categoryName}>
                {item.categoryName}: {formatCurrency(item.amount)}
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </PageShell>
  );
}
