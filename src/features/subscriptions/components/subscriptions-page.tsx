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
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useApiMutation, useApiQuery } from "@/hooks/use-api";
import { formatCurrency } from "@/lib/utils";

const schema = z.object({
  name: z.string().min(2),
  amount: z.coerce.number().positive(),
  frequency: z.enum(["WEEKLY", "MONTHLY", "YEARLY"]),
  nextDueDate: z.string(),
  reminderDays: z.coerce.number().int().min(0).max(30),
  accountId: z.string().cuid().optional(),
  categoryId: z.string().cuid().optional(),
});

type Subscription = {
  id: string;
  name: string;
  amount: string;
  frequency: string;
  nextDueDate: string;
};

export function SubscriptionsPage() {
  const query = useApiQuery<{ subscriptions: Subscription[]; recurringCandidates: { description: string; occurrences: number; averageAmount: number }[] }>(
    ["subscriptions"],
    "/api/v1/workspaces/current/subscriptions",
  );

  const createMutation = useApiMutation<z.infer<typeof schema>, unknown>({
    path: "/api/v1/workspaces/current/subscriptions",
    method: "POST",
    invalidateKeys: [["subscriptions"]],
  });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      amount: 0,
      frequency: "MONTHLY",
      nextDueDate: new Date().toISOString().slice(0, 10),
      reminderDays: 3,
      accountId: "",
      categoryId: "",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    await createMutation.mutateAsync({
      ...values,
      nextDueDate: new Date(values.nextDueDate).toISOString(),
    });
    toast.success("Assinatura cadastrada");
    form.reset();
  });

  const subscriptions = query.data?.subscriptions ?? [];

  return (
    <PageShell
      title="Assinaturas"
      description="Detecte recorrÃªncias, acompanhe vencimentos e receba lembretes automÃ¡ticos."
    >
      <Card>
        <CardHeader>
          <CardTitle>Nova assinatura</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-4">
            <div className="space-y-1 md:col-span-2">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" {...form.register("name")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="amount">Valor</Label>
              <Input id="amount" type="number" step="0.01" {...form.register("amount")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="frequency">FrequÃªncia</Label>
              <Select id="frequency" {...form.register("frequency")}>
                <option value="WEEKLY">Semanal</option>
                <option value="MONTHLY">Mensal</option>
                <option value="YEARLY">Anual</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="nextDueDate">PrÃ³x. vencimento</Label>
              <Input id="nextDueDate" type="date" {...form.register("nextDueDate")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="reminderDays">Lembrar com (dias)</Label>
              <Input id="reminderDays" type="number" {...form.register("reminderDays")} />
            </div>
            <div className="md:col-span-4 flex justify-end">
              <Button type="submit">Cadastrar</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>CalendÃ¡rio de vencimentos</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={subscriptions}
            loading={query.isLoading}
            columns={[
              { key: "name", header: "Assinatura", render: (item) => item.name },
              { key: "amount", header: "Valor", render: (item) => formatCurrency(Number(item.amount)) },
              { key: "frequency", header: "FrequÃªncia", render: (item) => item.frequency },
              {
                key: "nextDueDate",
                header: "PrÃ³x. vencimento",
                render: (item) => new Date(item.nextDueDate).toLocaleDateString("pt-BR"),
              },
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>RecorrÃªncias detectadas</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {query.data?.recurringCandidates.map((candidate) => (
              <li key={candidate.description}>
                {candidate.description} - {candidate.occurrences} ocorrÃªncias - mÃ©dia {formatCurrency(candidate.averageAmount)}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </PageShell>
  );
}

