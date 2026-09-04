import { DatabaseSync, type StatementSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { DATABASE_PATH } from "../config.js";
import { migrations } from "./migrations/registry.js";

/* -------------------------------------------------------------------------- */
/*                                  Database                                  */
/* -------------------------------------------------------------------------- */

export class Database {
  private static connection: DatabaseSync | undefined;
  private static readonly statements = new Map<string, StatementSync>();
  private static savepointDepth = 0;

  /* -------------------------------------------------------------------------- */
  /*                                   Getters                                  */
  /* -------------------------------------------------------------------------- */

  static get db(): DatabaseSync {
    if (!this.connection) {
      this.connection = this.open();
    }

    return this.connection;
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Methods                                  */
  /* -------------------------------------------------------------------------- */

  static prepare(sql: string): StatementSync {
    const cached = this.statements.get(sql);

    if (cached) {
      return cached;
    }

    const statement = this.db.prepare(sql);
    this.statements.set(sql, statement);

    return statement;
  }

  static exec(sql: string): void {
    this.db.exec(sql);
  }

  static transaction<T>(fn: () => T): T {
    const db = this.db;
    const nested = this.savepointDepth > 0;
    const savepoint = `gideon_sp_${this.savepointDepth}`;

    db.exec(nested ? `SAVEPOINT ${savepoint}` : "BEGIN IMMEDIATE");
    this.savepointDepth += 1;

    try {
      const result = fn();

      db.exec(nested ? `RELEASE ${savepoint}` : "COMMIT");

      return result;
    } catch (error) {
      db.exec(nested ? `ROLLBACK TO ${savepoint}` : "ROLLBACK");

      if (nested) {
        db.exec(`RELEASE ${savepoint}`);
      }

      throw error;
    } finally {
      this.savepointDepth -= 1;
    }
  }

  static close(): void {
    if (!this.connection) {
      return;
    }

    this.statements.clear();
    this.savepointDepth = 0;
    this.connection.close();
    this.connection = undefined;
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Private                                  */
  /* -------------------------------------------------------------------------- */

  private static open(): DatabaseSync {
    if (DATABASE_PATH !== ":memory:") {
      fs.mkdirSync(path.dirname(path.resolve(DATABASE_PATH)), {
        recursive: true,
      });
    }

    const db = new DatabaseSync(DATABASE_PATH, {
      enableForeignKeyConstraints: true,
    });

    db.exec("PRAGMA journal_mode = WAL");
    db.exec("PRAGMA busy_timeout = 5000");
    db.exec("PRAGMA synchronous = NORMAL");

    this.connection = db;

    try {
      this.migrate();
    } catch (error) {
      this.connection = undefined;
      db.close();

      throw error;
    }

    return db;
  }

  private static migrate(): void {
    this.exec(`
      CREATE TABLE IF NOT EXISTS migrations (
        id         INTEGER PRIMARY KEY,
        name       TEXT NOT NULL,
        applied_at TEXT NOT NULL
      )
    `);

    const applied = new Set(
      this.db
        .prepare("SELECT id FROM migrations")
        .all()
        .map((row) => Number(row["id"])),
    );

    const pending = [...migrations].sort((a, b) => a.id - b.id);

    for (const migration of pending) {
      if (applied.has(migration.id)) {
        continue;
      }

      this.transaction(() => {
        this.db.exec(migration.up);
        this.db
          .prepare(
            "INSERT INTO migrations (id, name, applied_at) VALUES (?, ?, ?)",
          )
          .run(migration.id, migration.name, new Date().toISOString());
      });
    }
  }
}
