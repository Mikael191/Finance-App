import { Queue } from "bullmq";
import { redis } from "@/lib/redis";

type AppQueues = {
  notifications: Queue;
  reports: Queue;
};

const globalForQueues = globalThis as unknown as { appQueues?: AppQueues };

function createQueues(): AppQueues {
  return {
    notifications: new Queue("notifications", { connection: redis }),
    reports: new Queue("reports", { connection: redis }),
  };
}

export function getQueues(): AppQueues {
  if (!globalForQueues.appQueues) {
    globalForQueues.appQueues = createQueues();
  }
  return globalForQueues.appQueues;
}

export async function enqueueWeeklySummary(workspaceId: string): Promise<void> {
  const queues = getQueues();
  await queues.reports.add(
    "weekly-summary",
    { workspaceId },
    {
      removeOnComplete: 50,
      removeOnFail: 100,
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 1000,
      },
    },
  );
}

export async function enqueueBudgetAlert(payload: {
  workspaceId: string;
  userId: string;
  budgetItemId: string;
  ratio: number;
}): Promise<void> {
  const queues = getQueues();
  await queues.notifications.add("budget-alert", payload, {
    removeOnComplete: 100,
    removeOnFail: 100,
    attempts: 3,
  });
}

export async function enqueueDueReminder(payload: {
  workspaceId: string;
  userId: string;
  subscriptionId: string;
}): Promise<void> {
  const queues = getQueues();
  await queues.notifications.add("due-reminder", payload, {
    removeOnComplete: 100,
    removeOnFail: 100,
    attempts: 3,
  });
}

