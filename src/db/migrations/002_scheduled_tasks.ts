import type { Migration } from "../../types/database.js";

export const migration: Migration = {
  id: 2,
  name: "scheduled_tasks",
  up: `
    CREATE TABLE scheduled_tasks (
      id            TEXT PRIMARY KEY,
      name          TEXT,
      prompt        TEXT NOT NULL,
      session_id    TEXT REFERENCES sessions(id) ON DELETE SET NULL,
      schedule_type TEXT NOT NULL,
      schedule      TEXT NOT NULL,
      status        TEXT NOT NULL DEFAULT 'active',
      next_run_at   TEXT NOT NULL,
      last_run_at   TEXT,
      run_count     INTEGER NOT NULL DEFAULT 0,
      created_at    TEXT NOT NULL,
      updated_at    TEXT NOT NULL
    );

    CREATE INDEX idx_scheduled_tasks_due ON scheduled_tasks(status, next_run_at);
  `,
};
