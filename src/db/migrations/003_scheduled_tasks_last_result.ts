import type { Migration } from "../../types/database.js";

export const migration: Migration = {
  id: 3,
  name: "scheduled_tasks_last_result",
  up: `ALTER TABLE scheduled_tasks ADD COLUMN last_result TEXT;`,
};
