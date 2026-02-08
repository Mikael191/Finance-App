import { parse as parseCsvSync } from "csv-parse/sync";
import { normalizeText } from "@/lib/utils";

export type ImportedTransactionRow = {
  date: Date;
  amount: number;
  description: string;
  currency: string;
};

export function parseCsvTransactions(content: string): ImportedTransactionRow[] {
  const records = parseCsvSync(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as Record<string, string>[];

  return records.map((record) => {
    const date = record.date ?? record.data ?? record.transaction_date;
    const amount = record.amount ?? record.valor;
    const description = record.description ?? record.descricao ?? record.memo ?? "Sem descrição";
    const currency = record.currency ?? record.moeda ?? "BRL";

    if (!date || !amount) {
      throw new Error("CSV inválido: colunas date e amount são obrigatórias");
    }

    return {
      date: new Date(date),
      amount: Number(String(amount).replace(",", ".")),
      description,
      currency,
    };
  });
}

export function parseOfxTransactions(content: string): ImportedTransactionRow[] {
  const blocks = content.match(/<STMTTRN>[\s\S]*?<\/STMTTRN>/g) ?? [];

  return blocks.map((block) => {
    const dateRaw = /<DTPOSTED>([^<\n\r]+)/.exec(block)?.[1]?.slice(0, 8);
    const amountRaw = /<TRNAMT>([^<\n\r]+)/.exec(block)?.[1];
    const description = /<MEMO>([^<\n\r]+)/.exec(block)?.[1] ?? "OFX Import";

    if (!dateRaw || !amountRaw) {
      throw new Error("OFX inválido: transação sem data/valor");
    }

    const yyyy = dateRaw.slice(0, 4);
    const mm = dateRaw.slice(4, 6);
    const dd = dateRaw.slice(6, 8);

    return {
      date: new Date(`${yyyy}-${mm}-${dd}T00:00:00Z`),
      amount: Number(amountRaw),
      description: normalizeText(description),
      currency: "BRL",
    };
  });
}

export function computeTransactionChecksum(input: {
  date: Date;
  amount: number;
  description: string;
}): string {
  return normalizeText(`${input.date.toISOString().slice(0, 10)}|${input.amount.toFixed(2)}|${input.description}`);
}

