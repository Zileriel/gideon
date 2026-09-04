import type { Migration } from "../../types/database.js";

export const migration: Migration = {
  id: 1,
  name: "sessions",
  up: `
    CREATE TABLE sessions (
      id         TEXT PRIMARY KEY,
      title      TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE session_items (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      payload    TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX idx_session_items_session ON session_items(session_id, id);

    CREATE TABLE session_transactions (
      session_id   TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      operation_id TEXT NOT NULL,
      payload      TEXT NOT NULL,
      created_at   TEXT NOT NULL,
      PRIMARY KEY (session_id, operation_id)
    );

    CREATE INDEX idx_sessions_updated_at ON sessions(updated_at DESC);
  `,
};
