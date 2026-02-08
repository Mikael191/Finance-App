"use client";

import { DataTable } from "@/components/ui/data-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageShell } from "@/components/layout/page-shell";
import { useApiQuery } from "@/hooks/use-api";
import { formatCurrency } from "@/lib/utils";

type AccountDetails = {
  id: string;
  name: string;
  type: string;
  currency: string;
  currentBalance: string;
  balanceSnapshots: { id: string; balance: string; snapshotAt: string; note?: string | null }[];
  transactions: { id: string; description: string; amount: string; occurredAt: string; type: string }[];
};

export function AccountDetailsPage({ id }: { id: string }) {
  const query = useApiQuery<AccountDetails>(["account", id], `/api/v1/workspaces/current/accounts/${id}`);
  const account = query.data;

  return (
    <PageShell
      title={account?.name ?? "Conta"}
      description={`Tipo: ${account?.type ?? "-"} | Saldo atual: ${formatCurrency(Number(account?.currentBalance ?? 0), account?.currency ?? "BRL")}`}
    >
      <Card>
        <CardHeader>
          <CardTitle>Histórico de saldo</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={account?.balanceSnapshots ?? []}
            loading={query.isLoading}
            columns={[
              {
                key: "snapshotAt",
                header: "Data",
                render: (item) => new Date(item.snapshotAt).toLocaleDateString("pt-BR"),
              },
              { key: "balance", header: "Saldo", render: (item) => formatCurrency(Number(item.balance), account?.currency ?? "BRL") },
              { key: "note", header: "Nota", render: (item) => item.note ?? "-" },
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Transações recentes</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={account?.transactions ?? []}
            loading={query.isLoading}
            columns={[
              { key: "description", header: "Descrição", render: (item) => item.description },
              { key: "type", header: "Tipo", render: (item) => item.type },
              { key: "amount", header: "Valor", render: (item) => formatCurrency(Number(item.amount), account?.currency ?? "BRL") },
              {
                key: "occurredAt",
                header: "Data",
                render: (item) => new Date(item.occurredAt).toLocaleDateString("pt-BR"),
              },
            ]}
          />
        </CardContent>
      </Card>
    </PageShell>
  );
}
