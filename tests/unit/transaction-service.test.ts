import { Prisma } from "@prisma/client";
import { beforeAll, afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { computeTransactionChecksum } from "@/lib/importers";
import { TransactionService } from "@/server/services/transaction-service";

describe("TransactionService", () => {
  let workspaceId = "";
  let userId = "";
  let accountId = "";

  beforeAll(async () => {
    await prisma.reconciliationMatch.deleteMany();
    await prisma.importRow.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.importBatch.deleteMany();
    await prisma.account.deleteMany();
    await prisma.membership.deleteMany();
    await prisma.workspace.deleteMany();
    await prisma.user.deleteMany();

    const user = await prisma.user.create({
      data: {
        name: "Test User",
        email: "test-service@finance.app",
        emailVerifiedAt: new Date(),
      },
    });

    const workspace = await prisma.workspace.create({
      data: {
        name: "Test Workspace",
        slug: `test-${Date.now()}`,
        ownerId: user.id,
      },
    });

    await prisma.membership.create({
      data: {
        workspaceId: workspace.id,
        userId: user.id,
        role: "OWNER",
        canRead: true,
        canEdit: true,
        canManageMembers: true,
      },
    });

    const account = await prisma.account.create({
      data: {
        workspaceId: workspace.id,
        name: "Test Checking",
        type: "CHECKING",
        currency: "BRL",
        initialBalance: new Prisma.Decimal(1000),
        currentBalance: new Prisma.Decimal(1000),
      },
    });

    workspaceId = workspace.id;
    userId = user.id;
    accountId = account.id;
  });

  beforeEach(async () => {
    await prisma.reconciliationMatch.deleteMany({ where: { workspaceId } });
    await prisma.importRow.deleteMany({ where: { workspaceId } });
    await prisma.transaction.deleteMany({ where: { workspaceId } });
    await prisma.importBatch.deleteMany({ where: { workspaceId } });
    await prisma.account.update({
      where: { id: accountId },
      data: {
        currentBalance: new Prisma.Decimal(1000),
      },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("creates expense transaction and updates account balance", async () => {
    await TransactionService.create(workspaceId, userId, {
      accountId,
      type: "EXPENSE",
      amount: 150,
      currency: "BRL",
      description: "Compra teste",
      occurredAt: new Date("2026-02-01T00:00:00.000Z"),
      recurrenceFrequency: "NONE",
      recurrenceInterval: 1,
    });

    const account = await prisma.account.findUniqueOrThrow({ where: { id: accountId } });
    expect(Number(account.currentBalance)).toBe(850);

    const txCount = await prisma.transaction.count({ where: { workspaceId } });
    expect(txCount).toBe(1);
  });

  it("imports csv and deduplicates by checksum", async () => {
    const date = new Date("2026-02-02T00:00:00.000Z");
    const checksum = computeTransactionChecksum({
      date,
      amount: 120.5,
      description: "Supermarket",
    });

    await prisma.transaction.create({
      data: {
        workspaceId,
        accountId,
        type: "EXPENSE",
        amount: new Prisma.Decimal(120.5),
        currency: "BRL",
        description: "Supermarket",
        normalizedDescription: "supermarket",
        occurredAt: date,
        checksum,
      },
    });

    const batch = await TransactionService.import(workspaceId, userId, {
      accountId,
      fileName: "import.csv",
      fileType: "CSV",
      content:
        "date,amount,description,currency\\n2026-02-02,-120.5,Supermarket,BRL\\n2026-02-03,-50,Coffee,BRL",
    });

    expect(batch.dedupedRows).toBe(1);
    expect(batch.processedRows).toBe(1);

    const rows = await prisma.importRow.findMany({ where: { importBatchId: batch.id } });
    expect(rows).toHaveLength(2);
  });
});
