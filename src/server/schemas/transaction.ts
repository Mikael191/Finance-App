import { RecurrenceFrequency, TransactionType } from "@prisma/client";
import { z } from "zod";

export const transactionCreateSchema = z.object({
  accountId: z.string().cuid(),
  type: z.nativeEnum(TransactionType),
  amount: z.coerce.number().positive(),
  currency: z.string().length(3).default("BRL"),
  exchangeRate: z.coerce.number().positive().optional(),
  description: z.string().min(1).max(255),
  notes: z.string().max(2000).optional(),
  occurredAt: z.coerce.date(),
  postedAt: z.coerce.date().optional(),
  categoryId: z.string().cuid().optional(),
  tagIds: z.array(z.string().cuid()).optional(),
  recurrenceFrequency: z.nativeEnum(RecurrenceFrequency).default(RecurrenceFrequency.NONE),
  recurrenceInterval: z.coerce.number().int().min(1).default(1),
  installmentCount: z.coerce.number().int().min(1).max(60).optional(),
  transferAccountId: z.string().cuid().optional(),
});

export const transactionUpdateSchema = transactionCreateSchema.partial();

export const transactionImportSchema = z.object({
  accountId: z.string().cuid(),
  fileName: z.string().min(3),
  fileType: z.enum(["CSV", "OFX"]),
  content: z.string().min(1),
});

