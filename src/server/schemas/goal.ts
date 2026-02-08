import { z } from "zod";

export const goalCreateSchema = z.object({
  name: z.string().min(2).max(120),
  description: z.string().max(500).optional(),
  targetAmount: z.coerce.number().positive(),
  currentAmount: z.coerce.number().min(0).default(0),
  currency: z.string().length(3).default("BRL"),
  targetDate: z.coerce.date().optional(),
  monthlyContribution: z.coerce.number().positive().optional(),
});

export const goalContributionSchema = z.object({
  goalId: z.string().cuid(),
  amount: z.coerce.number().positive(),
  contributedAt: z.coerce.date(),
  note: z.string().max(500).optional(),
});

