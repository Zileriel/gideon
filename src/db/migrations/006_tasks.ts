import type { Migration } from "../../types/database.js";

export const migration: Migration = {
  id: 6,
  name: "tasks",
  up: `
    CREATE TABLE tasks (
      id         TEXT PRIMARY KEY,
      session_id TEXT REFERENCES sessions(id) ON DELETE SET NULL,
      title      TEXT NOT NULL,
      status     TEXT NOT NULL DEFAULT 'pending',
      notes      TEXT,
      position   INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX idx_tasks_session_position ON tasks(session_id, position);
  `,
};
