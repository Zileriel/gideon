import { randomUUID } from "node:crypto";
import { Database } from "../client.js";
import type {
  CreateTaskOptions,
  ListTasksOptions,
  TaskRecord,
  TaskStatus,
} from "../../types/task.js";

type Row = Record<string, unknown>;

export class Tasks {
  static create(options: CreateTaskOptions): TaskRecord {
    const id = randomUUID();
    const now = new Date().toISOString();
    const sessionId = options.sessionId ?? null;
    const position = this.nextPosition(sessionId);

    Database.prepare(
      `INSERT INTO tasks (id, session_id, title, status, notes, position, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      sessionId,
      options.title,
      options.status ?? "pending",
      options.notes ?? null,
      position,
      now,
      now,
    );

    const record = this.find(id);
    if (!record) throw new Error(`Failed to create task ${id}.`);
    return record;
  }

  static find(id: string): TaskRecord | undefined {
    const row = Database.prepare("SELECT * FROM tasks WHERE id = ?").get(id);
    return row ? this.toRecord(row) : undefined;
  }

  static list(options: ListTasksOptions = {}): TaskRecord[] {
    const sessionId = options.includeAllSessions
      ? undefined
      : (options.sessionId ?? null);

    const rows =
      sessionId === undefined
        ? options.status
          ? Database.prepare(
              `SELECT * FROM tasks WHERE status = ? ORDER BY position ASC`,
            ).all(options.status)
          : Database.prepare(`SELECT * FROM tasks ORDER BY position ASC`).all()
        : options.status
          ? Database.prepare(
              `SELECT * FROM tasks WHERE session_id IS ? AND status = ? ORDER BY position ASC`,
            ).all(sessionId, options.status)
          : Database.prepare(
              `SELECT * FROM tasks WHERE session_id IS ? ORDER BY position ASC`,
            ).all(sessionId);

    return rows.map((row) => this.toRecord(row));
  }

  static updateStatus(id: string, status: TaskStatus): void {
    Database.prepare(
      "UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?",
    ).run(status, new Date().toISOString(), id);
  }

  static update(
    id: string,
    patch: { title?: string; notes?: string | null },
  ): void {
    const current = this.find(id);
    if (!current) throw new Error(`No task found with id "${id}".`);

    Database.prepare(
      "UPDATE tasks SET title = ?, notes = ?, updated_at = ? WHERE id = ?",
    ).run(
      patch.title ?? current.title,
      patch.notes === undefined ? current.notes : patch.notes,
      new Date().toISOString(),
      id,
    );
  }

  static delete(id: string): boolean {
    const result = Database.prepare("DELETE FROM tasks WHERE id = ?").run(id);
    return Number(result.changes) > 0;
  }

  static clear(sessionId: string | null): void {
    Database.prepare("DELETE FROM tasks WHERE session_id IS ?").run(sessionId);
  }

  private static nextPosition(sessionId: string | null): number {
    const row = Database.prepare(
      "SELECT COALESCE(MAX(position), -1) AS max_position FROM tasks WHERE session_id IS ?",
    ).get(sessionId);

    return Number(row?.["max_position"] ?? -1) + 1;
  }

  private static toRecord(row: Row): TaskRecord {
    return {
      id: String(row["id"]),
      sessionId: row["session_id"] === null ? null : String(row["session_id"]),
      title: String(row["title"]),
      status: String(row["status"]) as TaskStatus,
      notes: row["notes"] === null ? null : String(row["notes"]),
      position: Number(row["position"]),
      createdAt: String(row["created_at"]),
      updatedAt: String(row["updated_at"]),
    };
  }
}
