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
  type: z.enum(["CREDIT_CARD", "LOAN", "MORTGAGE", "OTHER"]),
  principalAmount: z.coerce.number().positive(),
  currentBalance: z.coerce.number().positive(),
  interestRate: z.coerce.number().min(0),
  minimumPayment: z.coerce.number().positive(),
  dueDay: z.coerce.number().int().min(1).max(31),
  startDate: z.string(),
  strategy: z.enum(["AVALANCHE", "SNOWBALL"]),
});

type Debt = {
  id: string;
  name: string;
  type: string;
  currentBalance: string;
  minimumPayment: string;
  interestRate: string;
  simulatedMonthsToPayoff: number;
  simulatedMonthsWithExtra: number;
  monthsSaved: number;
};

export function DebtsPage() {
  const query = useApiQuery<Debt[]>(["debts"], "/api/v1/workspaces/current/debts");
  const createMutation = useApiMutation<z.infer<typeof schema>, unknown>({
    path: "/api/v1/workspaces/current/debts",
    method: "POST",
    invalidateKeys: [["debts"]],
  });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      type: "CREDIT_CARD",
      principalAmount: 0,
      currentBalance: 0,
      interestRate: 0,
      minimumPayment: 0,
      dueDay: 10,
      startDate: new Date().toISOString().slice(0, 10),
      strategy: "AVALANCHE",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    await createMutation.mutateAsync({
      ...values,
      startDate: new Date(values.startDate).toISOString(),
    });
    toast.success("Dívida criada");
    form.reset();
  });

  return (
    <PageShell title="Dívidas" description="Gerencie cartões/empréstimos, estratégias avalanche/snowball e simulação de quitação.">
      <Card>
        <CardHeader>
          <CardTitle>Nova dívida</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-4">
            <div className="space-y-1 md:col-span-2">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" {...form.register("name")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="type">Tipo</Label>
              <Select id="type" {...form.register("type")}>
                <option value="CREDIT_CARD">Cartão</option>
                <option value="LOAN">Empréstimo</option>
                <option value="MORTGAGE">Financiamento</option>
                <option value="OTHER">Outro</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="strategy">Estratégia</Label>
              <Select id="strategy" {...form.register("strategy")}>
                <option value="AVALANCHE">Avalanche</option>
                <option value="SNOWBALL">Snowball</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="principalAmount">Principal</Label>
              <Input id="principalAmount" type="number" step="0.01" {...form.register("principalAmount")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="currentBalance">Saldo</Label>
              <Input id="currentBalance" type="number" step="0.01" {...form.register("currentBalance")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="interestRate">Juros anual (%)</Label>
              <Input id="interestRate" type="number" step="0.01" {...form.register("interestRate")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="minimumPayment">Parcela mínima</Label>
              <Input id="minimumPayment" type="number" step="0.01" {...form.register("minimumPayment")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="dueDay">Dia venc.</Label>
              <Input id="dueDay" type="number" {...form.register("dueDay")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="startDate">Início</Label>
              <Input id="startDate" type="date" {...form.register("startDate")} />
            </div>
            <div className="md:col-span-4 flex justify-end">
              <Button type="submit">Criar dívida</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Plano de pagamento</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={query.data ?? []}
            loading={query.isLoading}
            columns={[
              { key: "name", header: "Dívida", render: (item) => item.name },
              { key: "balance", header: "Saldo", render: (item) => formatCurrency(Number(item.currentBalance)) },
              { key: "min", header: "Mínimo", render: (item) => formatCurrency(Number(item.minimumPayment)) },
              { key: "interest", header: "Juros", render: (item) => `${item.interestRate}%` },
              {
                key: "sim",
                header: "Quitar",
                render: (item) => `${item.simulatedMonthsToPayoff}m -> ${item.simulatedMonthsWithExtra}m`,
              },
              { key: "saved", header: "Meses ganhos", render: (item) => item.monthsSaved },
            ]}
          />
        </CardContent>
      </Card>
    </PageShell>
  );
}
