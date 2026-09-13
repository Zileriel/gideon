import type { Migration } from "../../types/database.js";

export const migration: Migration = {
  id: 4,
  name: "memories",
  up: `
    CREATE TABLE memories (
      id         TEXT PRIMARY KEY,
      summary    TEXT NOT NULL,
      content    TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX idx_memories_updated_at ON memories(updated_at DESC);
  `,
};
