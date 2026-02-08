import { logger } from "@/lib/logger";
import { startWorkerRuntime } from "@/worker/runtime";

async function main() {
  const runtime = await startWorkerRuntime();
  let shuttingDown = false;

  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;

    logger.info({ signal }, "worker_shutdown_started");
    await runtime.close();
    process.exit(0);
  };

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });

  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
}

void main().catch((error) => {
  logger.error({ error: error.message }, "worker_startup_failed");
  process.exit(1);
});
