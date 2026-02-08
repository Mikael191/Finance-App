import { Prisma, RecurrenceFrequency, TransactionType } from "@prisma/client";
import { addDays, addMonths, isWithinInterval, subDays } from "date-fns";
import { prisma } from "@/lib/db";
import { createAuditLog } from "@/lib/audit";
import { ApiError } from "@/lib/problem";
import {
  computeTransactionChecksum,
  parseCsvTransactions,
  parseOfxTransactions,
} from "@/lib/importers";
import { normalizeText } from "@/lib/utils";
import {
  transactionCreateSchema,
  transactionImportSchema,
  transactionUpdateSchema,
} from "@/server/schemas/transaction";
import { z } from "zod";

type Metadata = { ipAddress?: string | null; userAgent?: string | null };

function toBalanceDelta(type: TransactionType, amount: number): number {
  if (type === TransactionType.INCOME) return amount;
  if (type === TransactionType.EXPENSE) return -amount;
  return 0;
}

async function applyRules(workspaceId: string, input: {
  description: string;
  amount: number;
  categoryId?: string;
  accountId?: string;
}) {
  if (input.categoryId) {
    return input;
  }

  const rules = await prisma.automationRule.findMany({
    where: {
      workspaceId,
      isActive: true,
    },
    orderBy: { priority: "asc" },
  });

  const normalized = normalizeText(input.description);

  const matched = rules.find((rule) => {
    const contains = normalized.includes(normalizeText(rule.descriptionContains));
    const min = rule.minAmount ? input.amount >= Number(rule.minAmount) : true;
    const max = rule.maxAmount ? input.amount <= Number(rule.maxAmount) : true;
    return contains && min && max;
  });

  return {
    ...input,
    categoryId: matched?.categoryId ?? input.categoryId,
    accountId: matched?.accountId ?? input.accountId,
    applyTagId: matched?.applyTagId,
  };
}

export class TransactionService {
  static async list(workspaceId: string, query: {
    page: number;
    perPage: number;
    search?: string;
    accountId?: string;
    categoryId?: string;
    from?: Date;
    to?: Date;
  }) {
    const where: Prisma.TransactionWhereInput = {
      workspaceId,
      deletedAt: null,
      accountId: query.accountId,
      categoryId: query.categoryId,
      occurredAt:
        query.from || query.to
          ? {
              gte: query.from,
              lte: query.to,
            }
          : undefined,
      OR: query.search
        ? [
            { description: { contains: query.search, mode: "insensitive" } },
            { notes: { contains: query.search, mode: "insensitive" } },
          ]
        : undefined,
    };

    const [items, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        skip: (query.page - 1) * query.perPage,
        take: query.perPage,
        include: {
          account: true,
          category: true,
          tags: {
            include: {
              tag: true,
            },
          },
        },
        orderBy: { occurredAt: "desc" },
      }),
      prisma.transaction.count({ where }),
    ]);

    return {
      items,
      total,
      page: query.page,
      perPage: query.perPage,
      totalPages: Math.ceil(total / query.perPage),
    };
  }

  static async create(
    workspaceId: string,
    userId: string,
    rawInput: z.infer<typeof transactionCreateSchema>,
    metadata?: Metadata,
  ) {
    const input = transactionCreateSchema.parse(rawInput);
    const account = await prisma.account.findFirst({
      where: {
        id: input.accountId,
        workspaceId,
        deletedAt: null,
      },
    });

    if (!account) {
      throw new ApiError({ status: 404, title: "Account not found" });
    }

    if (input.type === TransactionType.TRANSFER && !input.transferAccountId) {
      throw new ApiError({ status: 422, title: "transferAccountId is required for transfer" });
    }

    const normalizedDescription = normalizeText(input.description);
    const checksum = computeTransactionChecksum({
      date: input.occurredAt,
      amount: input.amount,
      description: input.description,
    });

    const installments = input.installmentCount ?? 1;
    const groupId = installments > 1 ? `inst-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` : null;

    const created = await prisma.$transaction(async (tx) => {
      const createdTransactions: string[] = [];
      let firstTransactionId: string | null = null;

      for (let i = 0; i < installments; i += 1) {
        const installmentDate = installments > 1 ? addMonths(input.occurredAt, i) : input.occurredAt;
        const ruled = await applyRules(workspaceId, {
          description: input.description,
          amount: input.amount,
          categoryId: input.categoryId,
          accountId: input.accountId,
        });

        const transaction = await tx.transaction.create({
          data: {
            workspaceId,
            accountId: ruled.accountId ?? input.accountId,
            type: input.type,
            amount: new Prisma.Decimal(input.amount),
            currency: input.currency,
            exchangeRate: input.exchangeRate ? new Prisma.Decimal(input.exchangeRate) : null,
            baseAmount: input.exchangeRate
              ? new Prisma.Decimal(input.amount * input.exchangeRate)
              : new Prisma.Decimal(input.amount),
            description:
              installments > 1 ? `${input.description} (${i + 1}/${installments})` : input.description,
            normalizedDescription,
            notes: input.notes,
            occurredAt: installmentDate,
            postedAt: input.postedAt,
            categoryId: ruled.categoryId,
            recurrenceFrequency: input.recurrenceFrequency,
            recurrenceInterval: input.recurrenceInterval,
            nextOccurrenceAt:
              input.recurrenceFrequency !== RecurrenceFrequency.NONE
                ? addMonths(installmentDate, input.recurrenceInterval)
                : null,
            installmentGroupId: groupId,
            installmentIndex: installments > 1 ? i + 1 : null,
            installmentCount: installments > 1 ? installments : null,
            checksum: installments > 1 ? `${checksum}-${i + 1}` : checksum,
            transferAccountId: input.transferAccountId,
            createdById: userId,
            tags:
              input.tagIds?.length
                ? {
                    create: input.tagIds.map((tagId) => ({ tagId })),
                  }
                : undefined,
          },
        });

        if (!firstTransactionId) {
          firstTransactionId = transaction.id;
        }

        createdTransactions.push(transaction.id);

        const delta = toBalanceDelta(input.type, input.amount);
        if (delta !== 0 || input.type === TransactionType.TRANSFER) {
          await tx.account.update({
            where: { id: transaction.accountId },
            data: {
              currentBalance: {
                increment:
                  input.type === TransactionType.TRANSFER ? -input.amount : delta,
              },
            },
          });
        }

        if (input.type === TransactionType.TRANSFER && input.transferAccountId) {
          const convertedAmount = input.exchangeRate ? input.amount * input.exchangeRate : input.amount;
          const targetTransaction = await tx.transaction.create({
            data: {
              workspaceId,
              accountId: input.transferAccountId,
              transferAccountId: input.accountId,
              type: TransactionType.TRANSFER,
              amount: new Prisma.Decimal(convertedAmount),
              currency: input.currency,
              exchangeRate: input.exchangeRate ? new Prisma.Decimal(input.exchangeRate) : null,
              baseAmount: new Prisma.Decimal(convertedAmount),
              description: `Transferência recebida: ${input.description}`,
              normalizedDescription,
              occurredAt: installmentDate,
              postedAt: input.postedAt,
              checksum: `${checksum}-mirror-${i + 1}`,
              linkedTransferTransactionId: transaction.id,
              createdById: userId,
            },
          });

          await tx.transaction.update({
            where: { id: transaction.id },
            data: {
              linkedTransferTransactionId: targetTransaction.id,
            },
          });

          await tx.account.update({
            where: { id: input.transferAccountId },
            data: {
              currentBalance: {
                increment: convertedAmount,
              },
            },
          });
        }
      }

      return {
        transactionId: firstTransactionId,
        createdCount: createdTransactions.length,
      };
    });

    await createAuditLog({
      workspaceId,
      actorId: userId,
      action: "transaction.create",
      entityType: "Transaction",
      entityId: created.transactionId ?? "n/a",
      metadata: {
        ...input,
        createdCount: created.createdCount,
      },
      ipAddress: metadata?.ipAddress,
      userAgent: metadata?.userAgent,
    });

    return created;
  }

  static async update(
    workspaceId: string,
    userId: string,
    id: string,
    rawInput: z.infer<typeof transactionUpdateSchema>,
    metadata?: Metadata,
  ) {
    const input = transactionUpdateSchema.parse(rawInput);
    const existing = await prisma.transaction.findFirst({
      where: {
        workspaceId,
        id,
        deletedAt: null,
      },
    });

    if (!existing) {
      throw new ApiError({ status: 404, title: "Transaction not found" });
    }

    const updated = await prisma.transaction.update({
      where: { id },
      data: {
        ...input,
        amount: input.amount ? new Prisma.Decimal(input.amount) : undefined,
        exchangeRate: input.exchangeRate ? new Prisma.Decimal(input.exchangeRate) : undefined,
        normalizedDescription: input.description ? normalizeText(input.description) : undefined,
      },
    });

    await createAuditLog({
      workspaceId,
      actorId: userId,
      action: "transaction.update",
      entityType: "Transaction",
      entityId: id,
      metadata: input,
      ipAddress: metadata?.ipAddress,
      userAgent: metadata?.userAgent,
    });

    return updated;
  }

  static async remove(workspaceId: string, userId: string, id: string, metadata?: Metadata) {
    const existing = await prisma.transaction.findFirst({
      where: {
        workspaceId,
        id,
        deletedAt: null,
      },
    });

    if (!existing) {
      throw new ApiError({ status: 404, title: "Transaction not found" });
    }

    await prisma.$transaction(async (tx) => {
      await tx.transaction.update({
        where: { id },
        data: { deletedAt: new Date() },
      });

      const amount = Number(existing.amount);
      if (existing.type === TransactionType.INCOME) {
        await tx.account.update({
          where: { id: existing.accountId },
          data: {
            currentBalance: {
              decrement: amount,
            },
          },
        });
      }

      if (existing.type === TransactionType.EXPENSE || existing.type === TransactionType.TRANSFER) {
        await tx.account.update({
          where: { id: existing.accountId },
          data: {
            currentBalance: {
              increment: amount,
            },
          },
        });
      }
    });

    await createAuditLog({
      workspaceId,
      actorId: userId,
      action: "transaction.delete",
      entityType: "Transaction",
      entityId: id,
      ipAddress: metadata?.ipAddress,
      userAgent: metadata?.userAgent,
    });
  }

  static async import(
    workspaceId: string,
    userId: string,
    rawInput: z.infer<typeof transactionImportSchema>,
    metadata?: Metadata,
  ) {
    const input = transactionImportSchema.parse(rawInput);
    const account = await prisma.account.findFirst({
      where: {
        workspaceId,
        id: input.accountId,
        deletedAt: null,
      },
    });

    if (!account) {
      throw new ApiError({ status: 404, title: "Account not found" });
    }

    const rows =
      input.fileType === "CSV"
        ? parseCsvTransactions(input.content)
        : parseOfxTransactions(input.content);

    const batch = await prisma.importBatch.create({
      data: {
        workspaceId,
        createdById: userId,
        sourceAccountId: input.accountId,
        fileName: input.fileName,
        fileType: input.fileType,
        totalRows: rows.length,
      },
    });

    let processedRows = 0;
    let dedupedRows = 0;
    let failedRows = 0;

    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const rowNumber = index + 1;
      const amount = Math.abs(row.amount);
      const type = row.amount < 0 ? TransactionType.EXPENSE : TransactionType.INCOME;
      const checksum = computeTransactionChecksum({
        date: row.date,
        amount,
        description: row.description,
      });

      try {
        const duplicate = await prisma.transaction.findFirst({
          where: {
            workspaceId,
            checksum,
            deletedAt: null,
          },
        });

        if (duplicate) {
          dedupedRows += 1;

          await prisma.importRow.create({
            data: {
              workspaceId,
              importBatchId: batch.id,
              rowIndex: rowNumber,
              rawData: row,
              normalizedData: {
                amount,
                type,
                checksum,
              },
              matchedTransactionId: duplicate.id,
              status: "deduped",
            },
          });

          await prisma.reconciliationMatch.create({
            data: {
              workspaceId,
              importRowId: (await prisma.importRow.findUniqueOrThrow({ where: { importBatchId_rowIndex: { importBatchId: batch.id, rowIndex: rowNumber } } })).id,
              transactionId: duplicate.id,
              confidence: 1,
              matchedBy: "auto_checksum",
            },
          });

          continue;
        }

        const nearby = await prisma.transaction.findMany({
          where: {
            workspaceId,
            amount: {
              equals: new Prisma.Decimal(amount),
            },
            occurredAt: {
              gte: subDays(row.date, 2),
              lte: addDays(row.date, 2),
            },
            deletedAt: null,
          },
          take: 5,
        });

        const likely = nearby.find((tx) =>
          isWithinInterval(tx.occurredAt, {
            start: subDays(row.date, 2),
            end: addDays(row.date, 2),
          }),
        );

        const created = await prisma.transaction.create({
          data: {
            workspaceId,
            accountId: input.accountId,
            type,
            amount: new Prisma.Decimal(amount),
            currency: row.currency,
            description: row.description,
            normalizedDescription: normalizeText(row.description),
            occurredAt: row.date,
            checksum,
            importBatchId: batch.id,
            createdById: userId,
          },
        });

        const importRow = await prisma.importRow.create({
          data: {
            workspaceId,
            importBatchId: batch.id,
            rowIndex: rowNumber,
            rawData: row,
            normalizedData: {
              type,
              amount,
              checksum,
            },
            matchedTransactionId: likely?.id,
            status: "processed",
          },
        });

        if (likely) {
          await prisma.reconciliationMatch.create({
            data: {
              workspaceId,
              importRowId: importRow.id,
              transactionId: likely.id,
              confidence: 0.7,
              matchedBy: "auto_amount_date",
            },
          });
        }

        const delta = toBalanceDelta(type, amount);
        await prisma.account.update({
          where: { id: input.accountId },
          data: {
            currentBalance: {
              increment: delta,
            },
          },
        });

        processedRows += 1;

        await createAuditLog({
          workspaceId,
          actorId: userId,
          action: "transaction.import.row",
          entityType: "Transaction",
          entityId: created.id,
          metadata: {
            batchId: batch.id,
            row: rowNumber,
          },
          ipAddress: metadata?.ipAddress,
          userAgent: metadata?.userAgent,
        });
      } catch (error) {
        failedRows += 1;

        await prisma.importRow.create({
          data: {
            workspaceId,
            importBatchId: batch.id,
            rowIndex: rowNumber,
            rawData: row,
            status: "failed",
            errorMessage: error instanceof Error ? error.message : "Unexpected import error",
          },
        });
      }
    }

    const finalBatch = await prisma.importBatch.update({
      where: { id: batch.id },
      data: {
        status: failedRows > 0 ? "FAILED" : "PROCESSED",
        processedRows,
        dedupedRows,
        failedRows,
      },
    });

    await createAuditLog({
      workspaceId,
      actorId: userId,
      action: "transaction.import",
      entityType: "ImportBatch",
      entityId: batch.id,
      metadata: {
        processedRows,
        dedupedRows,
        failedRows,
      },
      ipAddress: metadata?.ipAddress,
      userAgent: metadata?.userAgent,
    });

    return finalBatch;
  }
}


