import { AccountType } from "@prisma/client";
import { z } from "zod";

export const accountCreateSchema = z.object({
  name: z.string().min(2).max(120),
  type: z.nativeEnum(AccountType),
  currency: z.string().length(3).default("BRL"),
  initialBalance: z.coerce.number(),
  creditLimit: z.coerce.number().optional(),
  institutionName: z.string().max(120).optional(),
  maskedNumber: z.string().max(20).optional(),
  note: z.string().max(1000).optional(),
});

export const accountUpdateSchema = accountCreateSchema.partial();

export const accountBalanceSnapshotSchema = z.object({
  balance: z.coerce.number(),
  snapshotAt: z.coerce.date(),
  note: z.string().max(500).optional(),
});

