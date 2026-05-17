import { Hono } from "hono";
import { basicAuth } from "hono/basic-auth";
import { serveStatic } from "hono/bun";
import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
import { HonoAdapter } from "@bull-board/hono";
import { emailQueue, webhookQueue, scheduledQueue, allQueues } from "./queues";
import { startAllWorkers } from "./workers/index";
import { initDb, logJob } from "./db";

const REDIS_URL = process.env.REDIS_URL ?? "redis://localhost:6379";
const ADMIN_USER = process.env.ADMIN_USERNAME ?? "admin";
const ADMIN_PASS = process.env.ADMIN_PASSWORD ?? "changeme";
const PORT = Number(process.env.PORT ?? 3000);
const HAS_DB = Boolean(process.env.DATABASE_URL);

// Start workers
const workers = startAllWorkers(REDIS_URL);

// Persist job logs to Postgres if DATABASE_URL is available
if (HAS_DB) {
  await initDb();
  for (const worker of workers) {
    worker.on("completed", (job, result) =>
      logJob(job.id!, job.queueName, "completed", job.data, result).catch(console.error)
    );
    worker.on("failed", (job, err) =>
      logJob(job?.id!, job?.queueName!, "failed", job?.data, err.message).catch(console.error)
    );
  }
}

// Bull Board setup
const serverAdapter = new HonoAdapter(serveStatic);
createBullBoard({
  queues: allQueues.map((q) => new BullMQAdapter(q)),
  serverAdapter,
});
serverAdapter.setBasePath("/admin");

// Hono app
const app = new Hono();

// Health check — no auth
app.get("/health", (c) => c.json({ status: "ok", queues: allQueues.map((q) => q.name) }));

// Bull Board admin — basic auth protected
app.use(
  "/admin/*",
  basicAuth({ username: ADMIN_USER, password: ADMIN_PASS })
);
app.route("/admin", serverAdapter.registerPlugin());

// Job submission API
app.post("/jobs/email", async (c) => {
  const body = await c.req.json<{ to: string; subject: string; body: string }>();
  const job = await emailQueue.add("send", body, { attempts: 3, backoff: { type: "exponential", delay: 1000 } });
  return c.json({ id: job.id, queue: "email" }, 202);
});

app.post("/jobs/webhook", async (c) => {
  const body = await c.req.json<{ url: string; payload: unknown; headers?: Record<string, string> }>();
  const job = await webhookQueue.add("dispatch", body, { attempts: 5, backoff: { type: "exponential", delay: 2000 } });
  return c.json({ id: job.id, queue: "webhook" }, 202);
});

app.post("/jobs/scheduled", async (c) => {
  const body = await c.req.json<{ task: string; delay?: number; repeat?: { every: number } }>();
  const opts = {
    delay: body.delay,
    repeat: body.repeat,
    attempts: 3,
  };
  const job = await scheduledQueue.add("run", body, opts);
  return c.json({ id: job.id, queue: "scheduled" }, 202);
});

// Queue stats
app.get("/queues", async (c) => {
  const stats = await Promise.all(
    allQueues.map(async (q) => ({
      name: q.name,
      waiting: await q.getWaitingCount(),
      active: await q.getActiveCount(),
      completed: await q.getCompletedCount(),
      failed: await q.getFailedCount(),
      delayed: await q.getDelayedCount(),
    }))
  );
  return c.json(stats);
});

console.log(`Job Engine running on :${PORT}`);
console.log(`Admin UI: http://localhost:${PORT}/admin (${ADMIN_USER}/${ADMIN_PASS})`);

export default {
  port: PORT,
  fetch: app.fetch,
};
