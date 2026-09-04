import type { AgentInputItem } from "@openai/agents";
import { Database } from "../client.js";
import type {
  ListSessionsOptions,
  SessionRecord,
  SessionSummary,
} from "../../types/session.js";

/* -------------------------------------------------------------------------- */
/*                            Sessions Repository                             */
/* -------------------------------------------------------------------------- */

type SessionRow = Record<string, unknown>;

export class Sessions {
  /* -------------------------------------------------------------------------- */
  /*                                  Sessions                                  */
  /* -------------------------------------------------------------------------- */

  static ensure(id: string, title?: string | null): SessionRecord {
    return Database.transaction(() => {
      const now = new Date().toISOString();

      Database.prepare(
        `INSERT INTO sessions (id, title, created_at, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(id) DO NOTHING`,
      ).run(id, title ?? null, now, now);

      const record = this.find(id);

      if (!record) {
        throw new Error(`Failed to create session ${id}.`);
      }

      return record;
    });
  }

  static find(id: string): SessionRecord | undefined {
    const row = Database.prepare(
      "SELECT id, title, created_at, updated_at FROM sessions WHERE id = ?",
    ).get(id);

    return row ? this.toRecord(row) : undefined;
  }

  static list(options: ListSessionsOptions = {}): SessionSummary[] {
    const limit = options.limit ?? 50;
    const offset = options.offset ?? 0;

    const rows = Database.prepare(
      `SELECT s.id,
              s.title,
              s.created_at,
              s.updated_at,
              COUNT(i.id) AS item_count
       FROM sessions s
       LEFT JOIN session_items i ON i.session_id = s.id
       GROUP BY s.id
       ORDER BY s.updated_at DESC, s.rowid DESC
       LIMIT ? OFFSET ?`,
    ).all(limit, offset);

    return rows.map((row) => ({
      ...this.toRecord(row),
      itemCount: Number(row["item_count"] ?? 0),
    }));
  }

  static rename(id: string, title: string | null): void {
    Database.prepare(
      "UPDATE sessions SET title = ?, updated_at = ? WHERE id = ?",
    ).run(title, new Date().toISOString(), id);
  }

  static delete(id: string): boolean {
    const result = Database.prepare("DELETE FROM sessions WHERE id = ?").run(
      id,
    );

    return Number(result.changes) > 0;
  }

  static touch(id: string): void {
    Database.prepare("UPDATE sessions SET updated_at = ? WHERE id = ?").run(
      new Date().toISOString(),
      id,
    );
  }

  /* -------------------------------------------------------------------------- */
  /*                                    Items                                   */
  /* -------------------------------------------------------------------------- */

  static getItems(sessionId: string, limit?: number): AgentInputItem[] {
    if (limit !== undefined && limit <= 0) {
      return [];
    }

    const rows =
      limit === undefined
        ? Database.prepare(
            "SELECT payload FROM session_items WHERE session_id = ? ORDER BY id ASC",
          ).all(sessionId)
        : Database.prepare(
            `SELECT payload FROM (
               SELECT id, payload FROM session_items
               WHERE session_id = ?
               ORDER BY id DESC
               LIMIT ?
             ) ORDER BY id ASC`,
          ).all(sessionId, limit);

    return rows.map((row) => this.parseItem(row["payload"]));
  }

  static countItems(sessionId: string): number {
    const row = Database.prepare(
      "SELECT COUNT(*) AS total FROM session_items WHERE session_id = ?",
    ).get(sessionId);

    return Number(row?.["total"] ?? 0);
  }

  static addItems(sessionId: string, items: AgentInputItem[]): void {
    if (items.length === 0) {
      return;
    }

    Database.transaction(() => {
      const insert = Database.prepare(
        `INSERT INTO session_items (session_id, payload, created_at)
         VALUES (?, ?, ?)`,
      );
      const now = new Date().toISOString();

      for (const item of items) {
        insert.run(sessionId, JSON.stringify(item), now);
      }

      this.touch(sessionId);
    });
  }

  static popItem(sessionId: string): AgentInputItem | undefined {
    return Database.transaction(() => {
      const row = Database.prepare(
        `SELECT id, payload FROM session_items
         WHERE session_id = ?
         ORDER BY id DESC
         LIMIT 1`,
      ).get(sessionId);

      if (!row) {
        return undefined;
      }

      Database.prepare("DELETE FROM session_items WHERE id = ?").run(
        row["id"] as number,
      );

      this.touch(sessionId);

      return this.parseItem(row["payload"]);
    });
  }

  static clearItems(sessionId: string): void {
    Database.transaction(() => {
      Database.prepare("DELETE FROM session_items WHERE session_id = ?").run(
        sessionId,
      );
      Database.prepare(
        "DELETE FROM session_transactions WHERE session_id = ?",
      ).run(sessionId);

      this.touch(sessionId);
    });
  }

  static replaceItems(sessionId: string, items: AgentInputItem[]): void {
    Database.transaction(() => {
      Database.prepare("DELETE FROM session_items WHERE session_id = ?").run(
        sessionId,
      );

      this.addItems(sessionId, items);
      this.touch(sessionId);
    });
  }

  static replaceSuffix(
    sessionId: string,
    expectedSuffix: AgentInputItem[],
    replacement: AgentInputItem[],
  ): boolean {
    return Database.transaction(() => {
      const tail =
        expectedSuffix.length === 0
          ? []
          : Database.prepare(
              `SELECT id, payload FROM (
                 SELECT id, payload FROM session_items
                 WHERE session_id = ?
                 ORDER BY id DESC
                 LIMIT ?
               ) ORDER BY id ASC`,
            ).all(sessionId, expectedSuffix.length);

      if (tail.length !== expectedSuffix.length) {
        return false;
      }

      const matches = tail.every((row, index) => {
        const expected = expectedSuffix[index];

        return (
          expected !== undefined &&
          this.canonicalize(this.parseItem(row["payload"])) ===
            this.canonicalize(expected)
        );
      });

      if (!matches) {
        return false;
      }

      const deleteItem = Database.prepare(
        "DELETE FROM session_items WHERE id = ?",
      );

      for (const row of tail) {
        deleteItem.run(row["id"] as number);
      }

      this.addItems(sessionId, replacement);
      this.touch(sessionId);

      return true;
    });
  }

  /* -------------------------------------------------------------------------- */
  /*                                Transactions                                */
  /* -------------------------------------------------------------------------- */

  static transaction<T>(fn: () => T): T {
    return Database.transaction(fn);
  }

  static findTransaction(
    sessionId: string,
    operationId: string,
  ): string | undefined {
    const row = Database.prepare(
      `SELECT payload FROM session_transactions
       WHERE session_id = ? AND operation_id = ?`,
    ).get(sessionId, operationId);

    return row ? String(row["payload"]) : undefined;
  }

  static recordTransaction(
    sessionId: string,
    operationId: string,
    payload: string,
  ): void {
    Database.prepare(
      `INSERT INTO session_transactions (session_id, operation_id, payload, created_at)
       VALUES (?, ?, ?, ?)`,
    ).run(sessionId, operationId, payload, new Date().toISOString());
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Private                                  */
  /* -------------------------------------------------------------------------- */

  private static toRecord(row: SessionRow): SessionRecord {
    return {
      id: String(row["id"]),
      title: row["title"] === null ? null : String(row["title"]),
      createdAt: String(row["created_at"]),
      updatedAt: String(row["updated_at"]),
    };
  }

  private static parseItem(payload: unknown): AgentInputItem {
    return JSON.parse(String(payload)) as AgentInputItem;
  }

  static canonicalize(value: unknown): string {
    return JSON.stringify(this.sortKeys(value));
  }

  private static sortKeys(value: unknown): unknown {
    if (Array.isArray(value)) {
      return value.map((entry) => this.sortKeys(entry));
    }

    if (value === null || typeof value !== "object") {
      return value;
    }

    const record = value as Record<string, unknown>;

    return Object.fromEntries(
      Object.keys(record)
        .sort()
        .map((key) => [key, this.sortKeys(record[key])]),
    );
  }
}
