import { Prisma } from "@prisma/client";
import { createAuditLog } from "@/lib/audit";
import { InvestmentRepository } from "@/server/repositories/investment-repository";
import { investmentAssetSchema, investmentTransactionSchema } from "@/server/schemas/investment";
import { z } from "zod";

export class InvestmentService {
  static async listAssets(workspaceId: string) {
    return InvestmentRepository.listAssets(workspaceId);
  }

  static async listPositions(workspaceId: string) {
    const positions = await InvestmentRepository.listPositions(workspaceId);

    return positions.map((position) => {
      const quantity = Number(position.quantity);
      const avgCost = Number(position.avgCost);
      const marketPrice = Number(position.marketPrice ?? 0);
      const marketValue = marketPrice > 0 ? quantity * marketPrice : Number(position.marketValue ?? 0);
      const totalInvested = Number(position.totalInvested);
      const pnl = marketValue - totalInvested;

      return {
        ...position,
        marketValue,
        pnl,
        pnlPct: totalInvested > 0 ? (pnl / totalInvested) * 100 : 0,
        avgCost,
      };
    });
  }

  static async createAsset(workspaceId: string, userId: string, rawInput: z.infer<typeof investmentAssetSchema>) {
    const input = investmentAssetSchema.parse(rawInput);

    const asset = await InvestmentRepository.createAsset({
      workspace: {
        connect: { id: workspaceId },
      },
      symbol: input.symbol.toUpperCase(),
      name: input.name,
      type: input.type,
      currency: input.currency,
    });

    await createAuditLog({
      workspaceId,
      actorId: userId,
      action: "investment.asset.create",
      entityType: "InvestmentAsset",
      entityId: asset.id,
      metadata: input,
    });

    return asset;
  }

  static async createTransaction(
    workspaceId: string,
    userId: string,
    rawInput: z.infer<typeof investmentTransactionSchema>,
  ) {
    const input = investmentTransactionSchema.parse(rawInput);

    const transaction = await InvestmentRepository.createTransaction({
      workspace: {
        connect: { id: workspaceId },
      },
      asset: {
        connect: { id: input.assetId },
      },
      position: input.positionId
        ? {
            connect: { id: input.positionId },
          }
        : undefined,
      type: input.type,
      quantity: new Prisma.Decimal(input.quantity),
      price: new Prisma.Decimal(input.price),
      fees: new Prisma.Decimal(input.fees),
      currency: input.currency,
      executedAt: input.executedAt,
      note: input.note,
    });

    const currentPosition = input.positionId
      ? await InvestmentRepository.listPositions(workspaceId).then((positions) =>
          positions.find((position) => position.id === input.positionId),
        )
      : null;

    const previousQty = Number(currentPosition?.quantity ?? 0);
    const previousInvested = Number(currentPosition?.totalInvested ?? 0);
    const deltaQty = input.type === "SELL" ? -input.quantity : input.quantity;
    const nextQty = Math.max(0, previousQty + deltaQty);
    const deltaInvested = input.type === "SELL" ? -(input.quantity * input.price) : input.quantity * input.price + input.fees;
    const nextInvested = Math.max(0, previousInvested + deltaInvested);
    const nextAvgCost = nextQty > 0 ? nextInvested / nextQty : 0;

    await InvestmentRepository.upsertPosition({
      workspaceId,
      assetId: input.assetId,
      accountId: currentPosition?.accountId ?? undefined,
      quantity: nextQty,
      avgCost: nextAvgCost,
      totalInvested: nextInvested,
    });

    await createAuditLog({
      workspaceId,
      actorId: userId,
      action: "investment.transaction.create",
      entityType: "InvestmentTransaction",
      entityId: transaction.id,
      metadata: input,
    });

    return transaction;
  }
}
