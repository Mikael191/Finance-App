"use client";

import { useMemo } from "react";
import { BarChart, Bar, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageShell } from "@/components/layout/page-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useApiQuery } from "@/hooks/use-api";
import { formatCurrency } from "@/lib/utils";

export function ReportsPage() {
  const query = useApiQuery<{
    kpis: { income: number; expense: number; netCashFlow: number };
    charts: { byCategory: { categoryName: string; amount: number }[]; byAccount: { accountName: string; amount: number }[] };
    insights: { top5Expenses: { categoryName: string; amount: number }[]; anomalies: { categoryName: string; amount: number }[] };
  }>(["reports", "summary"], "/api/v1/workspaces/current/reports/summary");

  const byCategory = useMemo(() => query.data?.charts.byCategory ?? [], [query.data]);

  return (
    <PageShell title="Relatórios" description="Análises avançadas com filtros, KPIs e insights de variação.">
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Receitas</CardTitle>
          </CardHeader>
          <CardContent>{formatCurrency(query.data?.kpis.income ?? 0)}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Despesas</CardTitle>
          </CardHeader>
          <CardContent>{formatCurrency(query.data?.kpis.expense ?? 0)}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Fluxo líquido</CardTitle>
          </CardHeader>
          <CardContent>{formatCurrency(query.data?.kpis.netCashFlow ?? 0)}</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top categorias</CardTitle>
        </CardHeader>
        <CardContent className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byCategory}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="categoryName" />
              <YAxis />
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
              <Bar dataKey="amount" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Insights automáticos</CardTitle>
        </CardHeader>
        <CardContent>
          <h3 className="mb-2 font-medium">Top 5 gastos</h3>
          <ol className="mb-4 list-inside list-decimal text-sm text-slate-600 dark:text-slate-300">
            {query.data?.insights.top5Expenses.map((item) => (
              <li key={item.categoryName}>
                {item.categoryName}: {formatCurrency(item.amount)}
              </li>
            ))}
          </ol>

          <h3 className="mb-2 font-medium">Variações anormais</h3>
          <ul className="list-inside list-disc text-sm text-slate-600 dark:text-slate-300">
            {query.data?.insights.anomalies.map((item) => (
              <li key={item.categoryName}>
                {item.categoryName}: {formatCurrency(item.amount)}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </PageShell>
  );
}
