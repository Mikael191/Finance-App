import { Prisma, TransactionType } from "@prisma/client";
import { addDays, isBefore } from "date-fns";
import { prisma } from "@/lib/db";
import { enqueueDueReminder } from "@/lib/queue";
import { createAuditLog } from "@/lib/audit";
import { SubscriptionRepository } from "@/server/repositories/subscription-repository";
import { subscriptionCreateSchema } from "@/server/schemas/subscription";
import { z } from "zod";

export class SubscriptionService {
  static async list(workspaceId: string) {
    const [subscriptions, recurringCandidates] = await Promise.all([
      SubscriptionRepository.findMany(workspaceId),
      prisma.transaction.groupBy({
        by: ["normalizedDescription"],
        where: {
          workspaceId,
          type: TransactionType.EXPENSE,
          deletedAt: null,
        },
        _count: {
          normalizedDescription: true,
        },
        _avg: {
          amount: true,
        },
        having: {
          normalizedDescription: {
            _count: {
              gte: 3,
            },
          },
        },
      }),
    ]);

    return {
      subscriptions,
      recurringCandidates: recurringCandidates.map((candidate) => ({
        description: candidate.normalizedDescription,
        occurrences: candidate._count.normalizedDescription,
        averageAmount: Number(candidate._avg.amount ?? 0),
      })),
    };
  }

  static async create(workspaceId: string, userId: string, rawInput: z.infer<typeof subscriptionCreateSchema>) {
    const input = subscriptionCreateSchema.parse(rawInput);

    const subscription = await SubscriptionRepository.create({
      workspace: {
        connect: { id: workspaceId },
      },
      account: input.accountId
        ? {
            connect: { id: input.accountId },
          }
        : undefined,
      category: input.categoryId
        ? {
            connect: { id: input.categoryId },
          }
        : undefined,
      name: input.name,
      amount: new Prisma.Decimal(input.amount),
      currency: input.currency,
      frequency: input.frequency,
      nextDueDate: input.nextDueDate,
      reminderDays: input.reminderDays,
    });

    await createAuditLog({
      workspaceId,
      actorId: userId,
      action: "subscription.create",
      entityType: "Subscription",
      entityId: subscription.id,
      metadata: input,
    });

    return subscription;
  }

  static async scheduleReminders(workspaceId: string) {
    const memberships = await prisma.membership.findMany({
      where: { workspaceId },
      select: { userId: true },
    });

    const subscriptions = await prisma.subscription.findMany({
      where: {
        workspaceId,
        isActive: true,
        deletedAt: null,
      },
    });

    for (const subscription of subscriptions) {
      const reminderDate = addDays(subscription.nextDueDate, -subscription.reminderDays);
      if (isBefore(reminderDate, new Date())) {
        await Promise.all(
          memberships.map((member) =>
            enqueueDueReminder({
              workspaceId,
              userId: member.userId,
              subscriptionId: subscription.id,
            }),
          ),
        );
      }
    }
  }
}
