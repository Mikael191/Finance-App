import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export class InvestmentRepository {
  static listAssets(workspaceId: string) {
    return prisma.investmentAsset.findMany({
      where: { workspaceId },
      orderBy: { symbol: "asc" },
    });
  }

  static listPositions(workspaceId: string) {
    return prisma.investmentPosition.findMany({
      where: { workspaceId },
      include: {
        asset: true,
        account: true,
      },
      orderBy: { updatedAt: "desc" },
    });
  }

  static createAsset(data: Prisma.InvestmentAssetCreateInput) {
    return prisma.investmentAsset.create({ data });
  }

  static createTransaction(data: Prisma.InvestmentTransactionCreateInput) {
    return prisma.investmentTransaction.create({ data });
  }

  static upsertPosition(args: {
    workspaceId: string;
    assetId: string;
    accountId?: string;
    quantity: number;
    avgCost: number;
    totalInvested: number;
  }) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.investmentPosition.findFirst({
        where: {
          workspaceId: args.workspaceId,
          assetId: args.assetId,
          accountId: args.accountId ?? null,
        },
      });

      if (existing) {
        return tx.investmentPosition.update({
          where: { id: existing.id },
          data: {
            quantity: args.quantity,
            avgCost: args.avgCost,
            totalInvested: args.totalInvested,
          },
        });
      }

      return tx.investmentPosition.create({
        data: {
          workspaceId: args.workspaceId,
          assetId: args.assetId,
          accountId: args.accountId,
          quantity: args.quantity,
          avgCost: args.avgCost,
          totalInvested: args.totalInvested,
        },
      });
    });
  }
}

