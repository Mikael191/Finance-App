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

const assetSchema = z.object({
  symbol: z.string().min(1),
  name: z.string().min(2),
  type: z.enum(["STOCK", "ETF", "CRYPTO", "BOND", "FUND", "CASH"]),
  currency: z.string().length(3),
});

const txSchema = z.object({
  assetId: z.string().cuid(),
  type: z.enum(["BUY", "SELL", "DIVIDEND", "YIELD"]),
  quantity: z.coerce.number().positive(),
  price: z.coerce.number().positive(),
  fees: z.coerce.number().min(0),
  executedAt: z.string(),
});

type Asset = { id: string; symbol: string; name: string; type: string; currency: string };
type Position = {
  id: string;
  asset: { symbol: string; name: string };
  quantity: string;
  avgCost: number;
  totalInvested: string;
  marketValue: number;
  pnl: number;
  pnlPct: number;
};

export function InvestmentsPage() {
  const assetQuery = useApiQuery<Asset[]>(["investment-assets"], "/api/v1/workspaces/current/investments/assets");
  const positionQuery = useApiQuery<Position[]>(
    ["investment-positions"],
    "/api/v1/workspaces/current/investments/positions",
  );

  const createAssetMutation = useApiMutation<z.infer<typeof assetSchema>, unknown>({
    path: "/api/v1/workspaces/current/investments/assets",
    method: "POST",
    invalidateKeys: [["investment-assets"]],
  });

  const createTxMutation = useApiMutation<z.infer<typeof txSchema>, unknown>({
    path: "/api/v1/workspaces/current/investments/positions",
    method: "POST",
    invalidateKeys: [["investment-positions"]],
  });

  const assetForm = useForm<z.infer<typeof assetSchema>>({
    resolver: zodResolver(assetSchema),
    defaultValues: {
      symbol: "",
      name: "",
      type: "STOCK",
    },
  });

  const txForm = useForm<z.infer<typeof txSchema>>({
    resolver: zodResolver(txSchema),
    defaultValues: {
      assetId: "",
      type: "BUY",
      quantity: 0,
      price: 0,
      fees: 0,
      executedAt: new Date().toISOString().slice(0, 10),
    },
  });

  const onCreateAsset = assetForm.handleSubmit(async (values) => {
    await createAssetMutation.mutateAsync(values);
    toast.success("Ativo cadastrado");
    assetForm.reset();
  });

  const onCreateTx = txForm.handleSubmit(async (values) => {
    await createTxMutation.mutateAsync({
      ...values,
      executedAt: new Date(values.executedAt).toISOString(),
    });
    toast.success("Movimento registrado");
    txForm.reset();
  });

  return (
    <PageShell title="Investimentos" description="Carteira, custo mÃ©dio e rentabilidade bÃ¡sica de ativos.">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Novo ativo</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={onCreateAsset} className="space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="symbol">Ticker</Label>
                  <Input id="symbol" {...assetForm.register("symbol")} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="type">Tipo</Label>
                  <Select id="type" {...assetForm.register("type")}>
                    <option value="STOCK">AÃ§Ã£o</option>
                    <option value="ETF">ETF</option>
                    <option value="CRYPTO">Cripto</option>
                    <option value="BOND">Renda fixa</option>
                    <option value="FUND">Fundo</option>
                    <option value="CASH">Caixa</option>
                  </Select>
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="assetName">Nome</Label>
                <Input id="assetName" {...assetForm.register("name")} />
              </div>
              <Button type="submit">Cadastrar ativo</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Novo movimento</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={onCreateTx} className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="assetId">Ativo</Label>
                <Select id="assetId" {...txForm.register("assetId")}>
                  <option value="">Selecione</option>
                  {assetQuery.data?.map((asset) => (
                    <option key={asset.id} value={asset.id}>
                      {asset.symbol} - {asset.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="txType">Tipo</Label>
                  <Select id="txType" {...txForm.register("type")}>
                    <option value="BUY">Compra</option>
                    <option value="SELL">Venda</option>
                    <option value="DIVIDEND">Dividendo</option>
                    <option value="YIELD">Rendimento</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="executedAt">Data</Label>
                  <Input id="executedAt" type="date" {...txForm.register("executedAt")} />
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <Input type="number" step="0.0001" placeholder="Quantidade" {...txForm.register("quantity")} />
                <Input type="number" step="0.0001" placeholder="PreÃ§o" {...txForm.register("price")} />
                <Input type="number" step="0.01" placeholder="Taxas" {...txForm.register("fees")} />
              </div>
              <Button type="submit">Registrar</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>PosiÃ§Ãµes</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={positionQuery.data ?? []}
            loading={positionQuery.isLoading}
            columns={[
              { key: "asset", header: "Ativo", render: (item) => `${item.asset.symbol} - ${item.asset.name}` },
              { key: "quantity", header: "Qtd", render: (item) => Number(item.quantity).toFixed(4) },
              { key: "avg", header: "Custo mÃ©dio", render: (item) => formatCurrency(item.avgCost) },
              { key: "invested", header: "Investido", render: (item) => formatCurrency(Number(item.totalInvested)) },
              { key: "market", header: "Valor atual", render: (item) => formatCurrency(item.marketValue) },
              {
                key: "pnl",
                header: "P/L",
                render: (item) => `${formatCurrency(item.pnl)} (${item.pnlPct.toFixed(2)}%)`,
              },
            ]}
          />
        </CardContent>
      </Card>
    </PageShell>
  );
}


