import { Worker } from "bullmq";
import { NotificationType } from "@prisma/client";
import { env } from "@/lib/env";
import { redis } from "@/lib/redis";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/db";
import { getQueues } from "@/lib/queue";
import { createEmailNotification, createInAppNotification } from "@/lib/notifications";
import { BudgetService } from "@/server/services/budget-service";
import { SubscriptionService } from "@/server/services/subscription-service";
import { ReportService } from "@/server/services/report-service";

export type WorkerRuntime = {
  close: () => Promise<void>;
};

async function bootstrapSchedulers() {
  const queues = getQueues();

  await queues.reports.add(
    "weekly-summary-scheduler",
    {},
    {
      repeat: { pattern: "0 9 * * 1" },
      jobId: "weekly-summary-scheduler",
      removeOnComplete: true,
      removeOnFail: 10,
    },
  );

  await queues.notifications.add(
    "daily-reminders-scheduler",
    {},
    {
      repeat: { pattern: "0 8 * * *" },
      jobId: "daily-reminders-scheduler",
      removeOnComplete: true,
      removeOnFail: 10,
    },
  );
}

async function processWeeklySummary(workspaceId?: string) {
  const workspaces = workspaceId
    ? await prisma.workspace.findMany({ where: { id: workspaceId, deletedAt: null } })
    : await prisma.workspace.findMany({ where: { deletedAt: null } });

  for (const workspace of workspaces) {
    const report = await ReportService.summary(workspace.id);
    const members = await prisma.membership.findMany({
      where: { workspaceId: workspace.id },
      include: { user: true },
    });

    const summaryText = `Resumo semanal: receita ${report.kpis.income.toFixed(2)} | despesas ${report.kpis.expense.toFixed(2)} | saldo ${report.kpis.netCashFlow.toFixed(2)}`;

    await Promise.all(
      members.map(async (member) => {
        await createInAppNotification({
          workspaceId: workspace.id,
          userId: member.userId,
          type: NotificationType.WEEKLY_SUMMARY,
          title: "Resumo semanal",
          body: summaryText,
        });

        await createEmailNotification({
          workspaceId: workspace.id,
          userId: member.userId,
          type: NotificationType.WEEKLY_SUMMARY,
          title: "Seu resumo semanal",
          body: summaryText,
          email: member.user.email,
        });
      }),
    );
  }
}

export async function startWorkerRuntime(): Promise<WorkerRuntime> {
  const notificationWorker = new Worker(
    "notifications",
    async (job) => {
      if (job.name === "budget-alert") {
        const user = await prisma.user.findUnique({ where: { id: job.data.userId } });
        if (!user) return;

        const body = `Seu orcamento atingiu ${Math.round(job.data.ratio * 100)}% do limite.`;

        await createInAppNotification({
          workspaceId: job.data.workspaceId,
          userId: job.data.userId,
          type: NotificationType.BUDGET_ALERT,
          title: "Alerta de orcamento",
          body,
        });

        await createEmailNotification({
          workspaceId: job.data.workspaceId,
          userId: job.data.userId,
          type: NotificationType.BUDGET_ALERT,
          title: "Alerta de orcamento",
          body,
          email: user.email,
        });
      }

      if (job.name === "due-reminder") {
        const [user, subscription] = await Promise.all([
          prisma.user.findUnique({ where: { id: job.data.userId } }),
          prisma.subscription.findUnique({ where: { id: job.data.subscriptionId } }),
        ]);

        if (!user || !subscription) return;

        const body = `A assinatura ${subscription.name} vence em breve.`;

        await createInAppNotification({
          workspaceId: job.data.workspaceId,
          userId: job.data.userId,
          type: NotificationType.BILL_DUE,
          title: "Lembrete de vencimento",
          body,
        });

        await createEmailNotification({
          workspaceId: job.data.workspaceId,
          userId: job.data.userId,
          type: NotificationType.BILL_DUE,
          title: "Lembrete de vencimento",
          body,
          email: user.email,
        });
      }

      if (job.name === "daily-reminders-scheduler") {
        const workspaces = await prisma.workspace.findMany({ where: { deletedAt: null } });
        await Promise.all(
          workspaces.map(async (workspace) => {
            await BudgetService.evaluateThresholds(workspace.id);
            await SubscriptionService.scheduleReminders(workspace.id);
          }),
        );
      }
    },
    {
      concurrency: env.WORKER_CONCURRENCY,
      connection: redis,
    },
  );

  const reportsWorker = new Worker(
    "reports",
    async (job) => {
      if (job.name === "weekly-summary" || job.name === "weekly-summary-scheduler") {
        await processWeeklySummary(job.data.workspaceId);
      }
    },
    {
      concurrency: env.WORKER_CONCURRENCY,
      connection: redis,
    },
  );

  notificationWorker.on("completed", (job) => {
    logger.info({ jobId: job.id, name: job.name }, "notification_job_completed");
  });

  notificationWorker.on("failed", (job, error) => {
    logger.error({ jobId: job?.id, name: job?.name, error: error.message }, "notification_job_failed");
  });

  reportsWorker.on("completed", (job) => {
    logger.info({ jobId: job.id, name: job.name }, "report_job_completed");
  });

  reportsWorker.on("failed", (job, error) => {
    logger.error({ jobId: job?.id, name: job?.name, error: error.message }, "report_job_failed");
  });

  await bootstrapSchedulers();
  logger.info("Worker started");

  return {
    close: async () => {
      await Promise.all([notificationWorker.close(), reportsWorker.close()]);
      await redis.quit();
    },
  };
}
