import { Worker } from "bullmq";

export interface WebhookJobData {
  url: string;
  payload: unknown;
  headers?: Record<string, string>;
}

export const startWebhookWorker = (redisUrl: string) => {
  return new Worker<WebhookJobData>(
    "webhook",
    async (job) => {
      console.log(`[webhook] Dispatching to ${job.data.url}`);
      const res = await fetch(job.data.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...job.data.headers },
        body: JSON.stringify(job.data.payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      return { status: res.status, timestamp: new Date().toISOString() };
    },
    { connection: { url: redisUrl }, concurrency: 10 }
  );
}
