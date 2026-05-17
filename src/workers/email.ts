import { Worker } from "bullmq";

export interface EmailJobData {
  to: string;
  subject: string;
  body: string;
}

export const startEmailWorker = (redisUrl: string) => {
  return new Worker<EmailJobData>(
    "email",
    async (job) => {
      console.log(`[email] Processing job ${job.id}: send to ${job.data.to}`);
      // Replace with your email provider (Resend, SendGrid, SES, etc.)
      await Bun.sleep(100);
      console.log(`[email] Sent "${job.data.subject}" to ${job.data.to}`);
      return { sent: true, timestamp: new Date().toISOString() };
    },
    { connection: { url: redisUrl }, concurrency: 5 }
  );
}
