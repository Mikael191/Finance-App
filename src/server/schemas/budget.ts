import { z } from "zod";

export const budgetCreateSchema = z.object({
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000).max(2100),
  name: z.string().min(2).max(80).default("Mensal"),
  carryOver: z.boolean().default(false),
  items: z
    .array(
      z.object({
        categoryId: z.string().cuid(),
        limitAmount: z.coerce.number().positive(),
      }),
    )
    .min(1),
});

