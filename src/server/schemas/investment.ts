import { InvestmentAssetType } from "@prisma/client";
import { z } from "zod";

export const investmentAssetSchema = z.object({
  symbol: z.string().min(1).max(20),
  name: z.string().min(2).max(120),
  type: z.nativeEnum(InvestmentAssetType),
  currency: z.string().length(3).default("BRL"),
});

export const investmentTransactionSchema = z.object({
  assetId: z.string().cuid(),
  positionId: z.string().cuid().optional(),
  type: z.enum(["BUY", "SELL", "DIVIDEND", "YIELD"]),
  quantity: z.coerce.number().positive(),
  price: z.coerce.number().positive(),
  fees: z.coerce.number().min(0).default(0),
  currency: z.string().length(3).default("BRL"),
  executedAt: z.coerce.date(),
  note: z.string().max(500).optional(),
});

