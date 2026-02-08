import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export class DebtRepository {
  static findMany(workspaceId: string) {
    return prisma.debt.findMany({
      where: {
        workspaceId,
        deletedAt: null,
      },
      include: {
        paymentPlans: {
          orderBy: { dueDate: "asc" },
          take: 12,
        },
        payments: {
          orderBy: { paidAt: "desc" },
          take: 8,
        },
      },
      orderBy: { updatedAt: "desc" },
    });
  }

  static create(data: Prisma.DebtCreateInput) {
    return prisma.debt.create({ data });
  }

  static createPayment(data: Prisma.DebtPaymentCreateInput) {
    return prisma.debtPayment.create({ data });
  }

  static update(id: string, data: Prisma.DebtUpdateInput) {
    return prisma.debt.update({ where: { id }, data });
  }
}

