import { Prisma } from "@prisma/client";
import { differenceInMonths } from "date-fns";
import { prisma } from "@/lib/db";
import { createAuditLog } from "@/lib/audit";
import { GoalRepository } from "@/server/repositories/goal-repository";
import { goalContributionSchema, goalCreateSchema } from "@/server/schemas/goal";
import { z } from "zod";

export class GoalService {
  static async list(workspaceId: string) {
    const goals = await GoalRepository.findMany(workspaceId);

    return goals.map((goal) => {
      const targetAmount = Number(goal.targetAmount);
      const currentAmount = Number(goal.currentAmount);
      const remaining = Math.max(0, targetAmount - currentAmount);

      const monthlyAverage =
        goal.contributions.length > 0
          ? goal.contributions.reduce((acc, contribution) => acc + Number(contribution.amount), 0) /
            goal.contributions.length
          : Number(goal.monthlyContribution ?? 0);

      const monthsToGoal = monthlyAverage > 0 ? Math.ceil(remaining / monthlyAverage) : null;
      const monthsUntilTargetDate = goal.targetDate ? differenceInMonths(goal.targetDate, new Date()) : null;

      return {
        ...goal,
        progress: targetAmount > 0 ? (currentAmount / targetAmount) * 100 : 0,
        remaining,
        monthsToGoal,
        monthsUntilTargetDate,
      };
    });
  }

  static async create(workspaceId: string, userId: string, rawInput: z.infer<typeof goalCreateSchema>) {
    const input = goalCreateSchema.parse(rawInput);

    const goal = await GoalRepository.create({
      workspace: {
        connect: { id: workspaceId },
      },
      name: input.name,
      description: input.description,
      targetAmount: new Prisma.Decimal(input.targetAmount),
      currentAmount: new Prisma.Decimal(input.currentAmount),
      currency: input.currency,
      targetDate: input.targetDate,
      monthlyContribution: input.monthlyContribution
        ? new Prisma.Decimal(input.monthlyContribution)
        : undefined,
    });

    await createAuditLog({
      workspaceId,
      actorId: userId,
      action: "goal.create",
      entityType: "Goal",
      entityId: goal.id,
      metadata: input,
    });

    return goal;
  }

  static async addContribution(
    workspaceId: string,
    userId: string,
    rawInput: z.infer<typeof goalContributionSchema>,
  ) {
    const input = goalContributionSchema.parse(rawInput);

    const contribution = await prisma.$transaction(async (tx) => {
      const created = await tx.goalContribution.create({
        data: {
          workspaceId,
          goalId: input.goalId,
          amount: new Prisma.Decimal(input.amount),
          contributedAt: input.contributedAt,
          note: input.note,
        },
      });

      await tx.goal.update({
        where: {
          id: input.goalId,
        },
        data: {
          currentAmount: {
            increment: input.amount,
          },
        },
      });

      return created;
    });

    await createAuditLog({
      workspaceId,
      actorId: userId,
      action: "goal.contribution.create",
      entityType: "GoalContribution",
      entityId: contribution.id,
      metadata: input,
    });

    return contribution;
  }
}
