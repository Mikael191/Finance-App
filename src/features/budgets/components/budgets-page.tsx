"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { PageShell } from "@/components/layout/page-shell";
import { DataTable } from "@/components/ui/data-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useApiMutation, useApiQuery } from "@/hooks/use-api";
import { formatCurrency } from "@/lib/utils";

const schema = z.object({
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2020),
  name: z.string().min(2),
  carryOver: z.boolean(),
  categoryId: z.string().cuid(),
  limitAmount: z.coerce.number().positive(),
});

type Category = { id: string; name: string };
type Budget = {
  id: string;
  month: number;
  year: number;
  name: string;
  items: { id: string; category: { name: string }; limitAmount: string; spent: number; ratio: number }[];
};

export function BudgetsPage() {
  const categoryQuery = useApiQuery<Category[]>(["categories"], "/api/v1/workspaces/current/categories");
  const budgetQuery = useApiQuery<Budget[]>(["budgets"], "/api/v1/workspaces/current/budgets");

  const createMutation = useApiMutation<
    {
      month: number;
      year: number;
      name: string;
      carryOver: boolean;
      items: { categoryId: string; limitAmount: number }[];
    },
    unknown
  >({
    path: "/api/v1/workspaces/current/budgets",
    method: "POST",
    invalidateKeys: [["budgets"]],
  });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
      name: "Mensal",
      carryOver: true,
      categoryId: "",
      limitAmount: 0,
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    await createMutation.mutateAsync({
      month: values.month,
      year: values.year,
      name: values.name,
      carryOver: values.carryOver,
      items: [{ categoryId: values.categoryId, limitAmount: values.limitAmount }],
    });

    toast.success("OrÃ§amento criado");
    form.reset({ ...values, limitAmount: 0 });
  });

  const rows = (budgetQuery.data ?? []).flatMap((budget) =>
    budget.items.map((item) => ({
      id: item.id,
      period: `${budget.month}/${budget.year}`,
      name: budget.name,
      category: item.category.name,
      limitAmount: Number(item.limitAmount),
      spent: item.spent,
      ratio: item.ratio,
    })),
  );

  return (
    <PageShell
      title="OrÃ§amentos"
      description="Planeje limites por categoria, monitore 80/100% e prepare carry-over mensal."
    >
      <Card>
        <CardHeader>
          <CardTitle>Novo orÃ§amento</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="month">MÃªs</Label>
              <Input id="month" type="number" {...form.register("month")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="year">Ano</Label>
              <Input id="year" type="number" {...form.register("year")} />
            </div>
            <div className="space-y-1 md:col-span-2">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" {...form.register("name")} />
            </div>
            <div className="space-y-1 md:col-span-2">
              <Label htmlFor="category">Categoria</Label>
              <select
                id="category"
                className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                {...form.register("categoryId")}
              >
                <option value="">Selecione</option>
                {categoryQuery.data?.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="limitAmount">Limite</Label>
              <Input id="limitAmount" type="number" step="0.01" {...form.register("limitAmount")} />
            </div>
            <div className="md:col-span-4 flex justify-end">
              <Button type="submit">Criar orÃ§amento</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Itens de orÃ§amento</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={rows}
            loading={budgetQuery.isLoading}
            columns={[
              { key: "period", header: "PerÃ­odo", render: (item) => item.period },
              { key: "name", header: "OrÃ§amento", render: (item) => item.name },
              { key: "category", header: "Categoria", render: (item) => item.category },
              { key: "limit", header: "Limite", render: (item) => formatCurrency(item.limitAmount) },
              { key: "spent", header: "Gasto", render: (item) => formatCurrency(item.spent) },
              { key: "ratio", header: "%", render: (item) => `${Math.round(item.ratio * 100)}%` },
            ]}
          />
        </CardContent>
      </Card>
    </PageShell>
  );
}

