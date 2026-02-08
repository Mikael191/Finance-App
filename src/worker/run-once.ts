import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { startWorkerRuntime } from "@/worker/runtime";

function getRunDurationMs(): number {
  const parsed = env.WORKER_RUN_ONCE_MS;

  if (!Number.isFinite(parsed) || parsed < 1000) {
    return 45000;
  }

  return Math.floor(parsed);
}

async function main() {
  const runtime = await startWorkerRuntime();
  const durationMs = getRunDurationMs();
  let shuttingDown = false;

  const shutdown = async (reason: string) => {
    if (shuttingDown) return;
    shuttingDown = true;

    logger.info({ reason }, "worker_run_once_shutdown_started");
    await runtime.close();
    logger.info({ reason }, "worker_run_once_shutdown_finished");
    process.exit(0);
  };

  logger.info({ durationMs }, "worker_run_once_started");

  const timer = setTimeout(() => {
    void shutdown("timeout");
  }, durationMs);

  process.on("SIGINT", () => {
    clearTimeout(timer);
    void shutdown("SIGINT");
  });

  process.on("SIGTERM", () => {
    clearTimeout(timer);
    void shutdown("SIGTERM");
  });
}

void main().catch((error) => {
  logger.error({ error: error.message }, "worker_run_once_failed");
  process.exit(1);
});
