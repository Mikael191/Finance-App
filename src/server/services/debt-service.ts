import { Prisma } from "@prisma/client";
import { addMonths } from "date-fns";
import { prisma } from "@/lib/db";
import { createAuditLog } from "@/lib/audit";
import { DebtRepository } from "@/server/repositories/debt-repository";
import { debtCreateSchema, debtPaymentSchema } from "@/server/schemas/debt";
import { z } from "zod";

export class DebtService {
  static async list(workspaceId: string) {
    const debts = await DebtRepository.findMany(workspaceId);

    return debts.map((debt) => {
      const currentBalance = Number(debt.currentBalance);
      const minimumPayment = Number(debt.minimumPayment);
      const monthlyRate = Number(debt.interestRate) / 12;

      const simulatedMonthsToPayoff =
        monthlyRate > 0
          ? Math.ceil(
              Math.log(minimumPayment / (minimumPayment - currentBalance * monthlyRate)) /
                Math.log(1 + monthlyRate),
            )
          : Math.ceil(currentBalance / minimumPayment);

      const extraPayment = minimumPayment * 1.5;
      const simulatedMonthsWithExtra =
        monthlyRate > 0
          ? Math.ceil(
              Math.log(extraPayment / (extraPayment - currentBalance * monthlyRate)) /
                Math.log(1 + monthlyRate),
            )
          : Math.ceil(currentBalance / extraPayment);

      return {
        ...debt,
        simulatedMonthsToPayoff,
        simulatedMonthsWithExtra,
        monthsSaved: Math.max(0, simulatedMonthsToPayoff - simulatedMonthsWithExtra),
      };
    });
  }

  static async create(workspaceId: string, userId: string, rawInput: z.infer<typeof debtCreateSchema>) {
    const input = debtCreateSchema.parse(rawInput);

    const debt = await DebtRepository.create({
      workspace: {
        connect: {
          id: workspaceId,
        },
      },
      name: input.name,
      type: input.type,
      principalAmount: new Prisma.Decimal(input.principalAmount),
      currentBalance: new Prisma.Decimal(input.currentBalance),
      interestRate: new Prisma.Decimal(input.interestRate),
      annualFee: input.annualFee ? new Prisma.Decimal(input.annualFee) : undefined,
      minimumPayment: new Prisma.Decimal(input.minimumPayment),
      dueDay: input.dueDay,
      strategy: input.strategy,
      startDate: input.startDate,
      endDate: input.endDate,
    });

    await prisma.debtPaymentPlan.createMany({
      data: Array.from({ length: 12 }).map((_, index) => ({
        workspaceId,
        debtId: debt.id,
        installmentNumber: index + 1,
        dueDate: addMonths(input.startDate, index),
        amount: new Prisma.Decimal(input.minimumPayment),
        principalPart: new Prisma.Decimal(input.minimumPayment * 0.7),
        interestPart: new Prisma.Decimal(input.minimumPayment * 0.3),
      })),
    });

    await createAuditLog({
      workspaceId,
      actorId: userId,
      action: "debt.create",
      entityType: "Debt",
      entityId: debt.id,
      metadata: input,
    });

    return debt;
  }

  static async addPayment(workspaceId: string, userId: string, rawInput: z.infer<typeof debtPaymentSchema>) {
    const input = debtPaymentSchema.parse(rawInput);

    const payment = await DebtRepository.createPayment({
      workspace: {
        connect: {
          id: workspaceId,
        },
      },
      debt: {
        connect: {
          id: input.debtId,
        },
      },
      sourceAccount: input.sourceAccountId
        ? {
            connect: {
              id: input.sourceAccountId,
            },
          }
        : undefined,
      amount: new Prisma.Decimal(input.amount),
      paidAt: input.paidAt,
      note: input.note,
    });

    await DebtRepository.update(input.debtId, {
      currentBalance: {
        decrement: input.amount,
      },
    });

    await createAuditLog({
      workspaceId,
      actorId: userId,
      action: "debt.payment.create",
      entityType: "DebtPayment",
      entityId: payment.id,
      metadata: input,
    });

    return payment;
  }
}
