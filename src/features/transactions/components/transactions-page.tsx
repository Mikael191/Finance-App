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

const transactionSchema = z.object({
  accountId: z.string().cuid(),
  type: z.enum(["EXPENSE", "INCOME", "TRANSFER"]),
  amount: z.coerce.number().positive(),
  currency: z.string().length(3),
  description: z.string().min(1),
  occurredAt: z.string(),
  transferAccountId: z.string().cuid().optional(),
});

const importSchema = z.object({
  accountId: z.string().cuid(),
  fileType: z.enum(["CSV", "OFX"]),
  fileName: z.string().min(3),
  content: z.string().min(1),
});

type Account = { id: string; name: string };
type Transaction = {
  id: string;
  type: string;
  amount: string;
  currency: string;
  description: string;
  occurredAt: string;
  account: { name: string };
};

type TransactionList = {
  items: Transaction[];
  total: number;
};

export function TransactionsPage() {
  const accountQuery = useApiQuery<Account[]>(["accounts"], "/api/v1/workspaces/current/accounts");
  const transactionQuery = useApiQuery<TransactionList>(
    ["transactions"],
    "/api/v1/workspaces/current/transactions?page=1&perPage=50",
  );

  const createMutation = useApiMutation<z.infer<typeof transactionSchema>, unknown>({
    path: "/api/v1/workspaces/current/transactions",
    method: "POST",
    invalidateKeys: [["transactions"]],
  });

  const importMutation = useApiMutation<z.infer<typeof importSchema>, unknown>({
    path: "/api/v1/workspaces/current/transactions/import",
    method: "POST",
    invalidateKeys: [["transactions"]],
  });

  const form = useForm<z.infer<typeof transactionSchema>>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      accountId: "",
      type: "EXPENSE",
      amount: 0,
      currency: "BRL",
      description: "",
      occurredAt: new Date().toISOString().slice(0, 10),
      transferAccountId: "",
    },
  });

  const importForm = useForm<z.infer<typeof importSchema>>({
    resolver: zodResolver(importSchema),
    defaultValues: {
      accountId: "",
      fileType: "CSV",
      fileName: "import.csv",
      content: "date,amount,description,currency\n2026-01-15,-120.5,Supermarket,BRL",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    await createMutation.mutateAsync({
      ...values,
      occurredAt: new Date(values.occurredAt).toISOString(),
    });
    toast.success("TransaÃ§Ã£o criada");
    form.reset();
  });

  const onImport = importForm.handleSubmit(async (values) => {
    await importMutation.mutateAsync(values);
    toast.success("ImportaÃ§Ã£o concluÃ­da");
  });

  const accounts = accountQuery.data ?? [];

  return (
    <PageShell
      title="TransaÃ§Ãµes"
      description="CRUD completo com parcelamento, recorrÃªncia, importaÃ§Ã£o CSV/OFX e reconciliaÃ§Ã£o."
    >
      <Card>
        <CardHeader>
          <CardTitle>Nova transaÃ§Ã£o</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1">
              <Label htmlFor="accountId">Conta</Label>
              <Select id="accountId" {...form.register("accountId")}>
                <option value="">Selecione</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="type">Tipo</Label>
              <Select id="type" {...form.register("type")}>
                <option value="EXPENSE">Despesa</option>
                <option value="INCOME">Receita</option>
                <option value="TRANSFER">TransferÃªncia</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="amount">Valor</Label>
              <Input id="amount" type="number" step="0.01" {...form.register("amount")} />
            </div>
            <div className="space-y-1 md:col-span-2">
              <Label htmlFor="description">DescriÃ§Ã£o</Label>
              <Input id="description" {...form.register("description")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="occurredAt">Data</Label>
              <Input id="occurredAt" type="date" {...form.register("occurredAt")} />
            </div>
            <div className="md:col-span-3 flex justify-end">
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Salvando..." : "Criar transaÃ§Ã£o"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Importar CSV/OFX</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onImport} className="grid gap-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="importAccountId">Conta</Label>
                <Select id="importAccountId" {...importForm.register("accountId")}>
                  <option value="">Selecione</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="fileType">Tipo</Label>
                <Select id="fileType" {...importForm.register("fileType")}>
                  <option value="CSV">CSV</option>
                  <option value="OFX">OFX</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="fileName">Nome do arquivo</Label>
                <Input id="fileName" {...importForm.register("fileName")} />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="content">ConteÃºdo</Label>
              <textarea
                id="content"
                rows={6}
                className="w-full rounded-md border border-slate-300 p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                {...importForm.register("content")}
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="secondary" disabled={importMutation.isPending}>
                {importMutation.isPending ? "Importando..." : "Importar"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>HistÃ³rico</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={transactionQuery.data?.items ?? []}
            loading={transactionQuery.isLoading}
            columns={[
              { key: "type", header: "Tipo", render: (item) => item.type },
              { key: "account", header: "Conta", render: (item) => item.account?.name ?? "-" },
              { key: "description", header: "DescriÃ§Ã£o", render: (item) => item.description },
              {
                key: "amount",
                header: "Valor",
                render: (item) => formatCurrency(Number(item.amount), item.currency),
              },
              {
                key: "date",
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

