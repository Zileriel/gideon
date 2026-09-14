import type { Migration } from "../../types/database.js";

export const migration: Migration = {
  id: 5,
  name: "personality_traits",
  up: `
    CREATE TABLE personality_traits (
      name          TEXT PRIMARY KEY,
      value         REAL NOT NULL,
      default_value REAL NOT NULL,
      spectrum_low  TEXT NOT NULL,
      spectrum_high TEXT NOT NULL,
      created_at    TEXT NOT NULL,
      updated_at    TEXT NOT NULL
    );
  `,
};
