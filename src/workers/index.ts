import { startEmailWorker } from "./email";
import { startWebhookWorker } from "./webhook";

export const startAllWorkers = (redisUrl: string) => {
  const workers = [
    startEmailWorker(redisUrl),
    startWebhookWorker(redisUrl),
  ];

  for (const worker of workers) {
    worker.on("completed", (job) =>
      console.log(`[worker] Job ${job.id} completed in queue "${job.queueName}"`)
    );
    worker.on("failed", (job, err) =>
      console.error(`[worker] Job ${job?.id} failed in queue "${job?.queueName}": ${err.message}`)
    );
  }

  return workers;
}
