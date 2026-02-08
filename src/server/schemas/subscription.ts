import { RecurrenceFrequency } from "@prisma/client";
import { z } from "zod";

export const subscriptionCreateSchema = z.object({
  accountId: z.string().cuid().optional(),
  categoryId: z.string().cuid().optional(),
  name: z.string().min(2).max(120),
  amount: z.coerce.number().positive(),
  currency: z.string().length(3).default("BRL"),
  frequency: z.nativeEnum(RecurrenceFrequency).default(RecurrenceFrequency.MONTHLY),
  nextDueDate: z.coerce.date(),
  reminderDays: z.coerce.number().int().min(0).max(30).default(3),
});

