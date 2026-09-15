import { randomUUID } from "node:crypto";
import { Database } from "../client.js";
import type {
  CreateMemoryOptions,
  ListMemoriesOptions,
  MemoryRecord,
} from "../../types/memory.js";

/* -------------------------------------------------------------------------- */
/*                             Memories Repository                            */
/* -------------------------------------------------------------------------- */

type MemoryRow = Record<string, unknown>;

const DEFAULT_LIST_LIMIT = 50;
const DEFAULT_SEARCH_LIMIT = 10;

export class Memories {
  static create(options: CreateMemoryOptions): MemoryRecord {
    const id = randomUUID();
    const now = new Date().toISOString();

    Database.prepare(
      `INSERT INTO memories (id, summary, content, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(id, options.summary, options.content, now, now);

    const record = this.find(id);

    if (!record) {
      throw new Error(`Failed to create memory ${id}.`);
    }

    return record;
  }

  static update(
    id: string,
    patch: { summary?: string; content?: string },
  ): void {
    const current = this.find(id);
    if (!current) throw new Error(`No memory found with id "${id}".`);

    Database.prepare(
      "UPDATE memories SET summary = ?, content = ?, updated_at = ? WHERE id = ?",
    ).run(
      patch.summary ?? current.summary,
      patch.content ?? current.content,
      new Date().toISOString(),
      id,
    );
  }

  static find(id: string): MemoryRecord | undefined {
    const row = Database.prepare(
      "SELECT id, summary, content, created_at, updated_at FROM memories WHERE id = ?",
    ).get(id);

    return row ? this.toRecord(row) : undefined;
  }

  static list(options: ListMemoriesOptions = {}): MemoryRecord[] {
    const limit = options.limit ?? DEFAULT_LIST_LIMIT;
    const offset = options.offset ?? 0;

    const rows = Database.prepare(
      `SELECT id, summary, content, created_at, updated_at FROM memories
       ORDER BY updated_at DESC, rowid DESC
       LIMIT ? OFFSET ?`,
    ).all(limit, offset);

    return rows.map((row) => this.toRecord(row));
  }

  static search(query: string, limit = DEFAULT_SEARCH_LIMIT): MemoryRecord[] {
    const trimmed = query.trim();

    if (!trimmed) {
      return [];
    }

    const like = `%${trimmed.toLowerCase()}%`;

    const rows = Database.prepare(
      `SELECT id, summary, content, created_at, updated_at FROM memories
       WHERE lower(summary) LIKE ? OR lower(content) LIKE ?
       ORDER BY updated_at DESC, rowid DESC
       LIMIT ?`,
    ).all(like, like, limit);

    return rows.map((row) => this.toRecord(row));
  }

  static delete(id: string): boolean {
    const result = Database.prepare("DELETE FROM memories WHERE id = ?").run(
      id,
    );

    return Number(result.changes) > 0;
  }

  static count(): number {
    const row = Database.prepare(
      "SELECT COUNT(*) AS total FROM memories",
    ).get();

    return Number(row?.["total"] ?? 0);
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Private                                  */
  /* -------------------------------------------------------------------------- */

  private static toRecord(row: MemoryRow): MemoryRecord {
    return {
      id: String(row["id"]),
      summary: String(row["summary"]),
      content: String(row["content"]),
      createdAt: String(row["created_at"]),
      updatedAt: String(row["updated_at"]),
    };
  }
}
