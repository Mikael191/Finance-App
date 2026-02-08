import { DebtStrategy, DebtType } from "@prisma/client";
import { z } from "zod";

export const debtCreateSchema = z.object({
  name: z.string().min(2).max(120),
  type: z.nativeEnum(DebtType),
  principalAmount: z.coerce.number().positive(),
  currentBalance: z.coerce.number().positive(),
  interestRate: z.coerce.number().min(0),
  annualFee: z.coerce.number().min(0).optional(),
  minimumPayment: z.coerce.number().positive(),
  dueDay: z.coerce.number().int().min(1).max(31),
  strategy: z.nativeEnum(DebtStrategy).default(DebtStrategy.AVALANCHE),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().optional(),
});

export const debtPaymentSchema = z.object({
  debtId: z.string().cuid(),
  sourceAccountId: z.string().cuid().optional(),
  amount: z.coerce.number().positive(),
  paidAt: z.coerce.date(),
  note: z.string().max(500).optional(),
});

