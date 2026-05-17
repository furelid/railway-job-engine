import { Queue } from "bullmq";

const connection = {
  url: process.env.REDIS_URL ?? "redis://localhost:6379",
};

export const emailQueue = new Queue("email", { connection });
export const webhookQueue = new Queue("webhook", { connection });
export const scheduledQueue = new Queue("scheduled", { connection });

export const allQueues = [emailQueue, webhookQueue, scheduledQueue];
