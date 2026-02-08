"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { PageShell } from "@/components/layout/page-shell";
import { useApiMutation, useApiQuery } from "@/hooks/use-api";
import { formatCurrency } from "@/lib/utils";

const schema = z.object({
  name: z.string().min(2),
  type: z.enum(["CHECKING", "SAVINGS", "CREDIT", "CASH", "INVESTMENT"]),
  currency: z.string().length(3),
  initialBalance: z.coerce.number(),
});

type Account = {
  id: string;
  name: string;
  type: string;
  currency: string;
  currentBalance: string;
};

export function AccountsPage() {
  const accountsQuery = useApiQuery<Account[]>(["accounts"], "/api/v1/workspaces/current/accounts");
  const createMutation = useApiMutation<z.infer<typeof schema>, Account>({
    path: "/api/v1/workspaces/current/accounts",
    method: "POST",
    invalidateKeys: [["accounts"]],
  });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      type: "CHECKING",
      currency: "BRL",
      initialBalance: 0,
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    await createMutation.mutateAsync(values);
    toast.success("Conta criada");
    form.reset();
  });

  return (
    <PageShell title="Contas" description="Gerencie contas correntes, poupanÃ§a, crÃ©dito e investimento.">
      <Card>
        <CardHeader>
          <CardTitle>Nova conta</CardTitle>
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
                <option value="CHECKING">Corrente</option>
                <option value="SAVINGS">PoupanÃ§a</option>
                <option value="CREDIT">CrÃ©dito</option>
                <option value="CASH">Dinheiro</option>
                <option value="INVESTMENT">Investimento</option>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="initialBalance">Saldo inicial</Label>
              <Input id="initialBalance" type="number" step="0.01" {...form.register("initialBalance")} />
            </div>

            <div className="md:col-span-4 flex justify-end">
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Salvando..." : "Criar conta"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lista de contas</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={accountsQuery.data ?? []}
            loading={accountsQuery.isLoading}
            columns={[
              { key: "name", header: "Nome", render: (item) => item.name },
              { key: "type", header: "Tipo", render: (item) => item.type },
              { key: "currency", header: "Moeda", render: (item) => item.currency },
              {
                key: "balance",
                header: "Saldo",
                render: (item) => formatCurrency(Number(item.currentBalance), item.currency),
              },
            ]}
          />
        </CardContent>
      </Card>
    </PageShell>
  );
}

