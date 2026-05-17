# Railway Job Engine

Production-ready background job processing with BullMQ, Redis, and Postgres.

[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/deploy/maRSMJ?referralCode=zQBXR3&utm_medium=integration&utm_source=template&utm_campaign=generic)

## What's included

- **BullMQ** workers for email, webhook, and scheduled job queues
- **Bull Board** admin UI at `/admin` to monitor and manage jobs
- **REST API** for submitting jobs to any queue
- **Postgres** audit log of all completed/failed jobs
- **Redis** for the BullMQ queue backend
- Health check at `/health`

## Services

| Service | Purpose |
|---------|---------|
| Job Engine (this repo) | Worker + Bull Board UI + API |
| Redis | BullMQ queue storage |
| Postgres | Job audit logs |

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `REDIS_URL` | — | Provided by Railway Redis plugin |
| `DATABASE_URL` | — | Provided by Railway Postgres plugin (optional) |
| `ADMIN_USERNAME` | `admin` | Bull Board login username |
| `ADMIN_PASSWORD` | `changeme` | Bull Board login password — **change this** |
| `PORT` | `3000` | Set automatically by Railway |

## API

### Submit a job

**Email:**
```bash
curl -X POST https://your-app.railway.app/jobs/email \
  -H "Content-Type: application/json" \
  -d '{"to": "user@example.com", "subject": "Hello", "body": "World"}'
```

**Webhook:**
```bash
curl -X POST https://your-app.railway.app/jobs/webhook \
  -H "Content-Type: application/json" \
  -d '{"url": "https://your-endpoint.com/hook", "payload": {"event": "order.created"}}'
```

**Scheduled (delayed by 30s):**
```bash
curl -X POST https://your-app.railway.app/jobs/scheduled \
  -H "Content-Type: application/json" \
  -d '{"task": "cleanup", "delay": 30000}'
```

### Queue stats

```bash
curl https://your-app.railway.app/queues
```

### Health check

```bash
curl https://your-app.railway.app/health
```

## Admin UI

Visit `/admin` in your browser. Protected with basic auth (`ADMIN_USERNAME` / `ADMIN_PASSWORD`).

## Adding custom job types

1. Add a new worker in `src/workers/`:

```typescript
// src/workers/resize.ts
import { Worker } from "bullmq";

export const startResizeWorker = (redisUrl: string) => {
  return new Worker("resize", async (job) => {
    // process job.data
  }, { connection: { url: redisUrl } });
}
```

2. Register the queue in `src/queues.ts`
3. Start the worker in `src/workers/index.ts`
4. Add a route in `src/index.ts`

## Local development

Requires Docker for Redis and Postgres, or set env vars to existing instances.

```bash
# .env
REDIS_URL=redis://localhost:6379
DATABASE_URL=postgresql://postgres:password@localhost:5432/jobengine

bun install
bun dev
```

## Troubleshooting

**Workers not processing:** Check `REDIS_URL` is set and Redis is reachable.

**Bull Board not loading:** Clear browser cache — Bull Board assets are served from the node_modules.

**Job always failing:** Check worker logs in Railway → Service → Deployments → Logs.

**Database errors on startup:** If `DATABASE_URL` is not set, Postgres logging is skipped automatically. Set `DATABASE_URL` to enable it.
