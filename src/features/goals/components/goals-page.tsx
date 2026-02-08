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
  name: z.string().min(2),
  targetAmount: z.coerce.number().positive(),
  currentAmount: z.coerce.number().min(0),
  monthlyContribution: z.coerce.number().positive().optional(),
  targetDate: z.string().optional(),
});

type Goal = {
  id: string;
  name: string;
  targetAmount: string;
  currentAmount: string;
  progress: number;
  monthsToGoal: number | null;
};

export function GoalsPage() {
  const query = useApiQuery<Goal[]>(["goals"], "/api/v1/workspaces/current/goals");
  const createMutation = useApiMutation<z.infer<typeof schema>, unknown>({
    path: "/api/v1/workspaces/current/goals",
    method: "POST",
    invalidateKeys: [["goals"]],
  });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      targetAmount: 0,
      currentAmount: 0,
      monthlyContribution: 0,
      targetDate: "",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    await createMutation.mutateAsync({
      ...values,
      targetDate: values.targetDate ? new Date(values.targetDate).toISOString() : undefined,
    });

    toast.success("Meta criada");
    form.reset();
  });

  return (
    <PageShell title="Metas" description="Defina metas de economia, aportes e projeção de prazo.">
      <Card>
        <CardHeader>
          <CardTitle>Nova meta</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-4">
            <div className="space-y-1 md:col-span-2">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" {...form.register("name")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="targetAmount">Objetivo</Label>
              <Input id="targetAmount" type="number" step="0.01" {...form.register("targetAmount")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="currentAmount">Atual</Label>
              <Input id="currentAmount" type="number" step="0.01" {...form.register("currentAmount")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="monthlyContribution">Aporte mensal</Label>
              <Input id="monthlyContribution" type="number" step="0.01" {...form.register("monthlyContribution")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="targetDate">Data alvo</Label>
              <Input id="targetDate" type="date" {...form.register("targetDate")} />
            </div>
            <div className="md:col-span-4 flex justify-end">
              <Button type="submit">Criar meta</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Progresso das metas</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={query.data ?? []}
            loading={query.isLoading}
            columns={[
              { key: "name", header: "Meta", render: (item) => item.name },
              { key: "target", header: "Objetivo", render: (item) => formatCurrency(Number(item.targetAmount)) },
              { key: "current", header: "Atual", render: (item) => formatCurrency(Number(item.currentAmount)) },
              { key: "progress", header: "Progresso", render: (item) => `${Math.round(item.progress)}%` },
              {
                key: "projection",
                header: "Projeção",
                render: (item) => (item.monthsToGoal ? `${item.monthsToGoal} meses` : "-"),
              },
            ]}
          />
        </CardContent>
      </Card>
    </PageShell>
  );
}
