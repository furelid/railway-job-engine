import { sql } from "bun";

export const initDb = async () => {
  await sql`
    CREATE TABLE IF NOT EXISTS job_logs (
      id          SERIAL PRIMARY KEY,
      job_id      TEXT NOT NULL,
      queue_name  TEXT NOT NULL,
      status      TEXT NOT NULL,
      data        JSONB,
      result      JSONB,
      error       TEXT,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    )
  `;
}

export const logJob = async (
  jobId: string,
  queueName: string,
  status: "completed" | "failed",
  data: unknown,
  resultOrError: unknown
) => {
  const isError = status === "failed";
  await sql`
    INSERT INTO job_logs (job_id, queue_name, status, data, result, error)
    VALUES (
      ${jobId}, ${queueName}, ${status}, ${JSON.stringify(data)},
      ${isError ? null : JSON.stringify(resultOrError)},
      ${isError ? String(resultOrError) : null}
    )
  `;
}
