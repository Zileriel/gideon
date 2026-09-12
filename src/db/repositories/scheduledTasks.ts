import { randomUUID } from "node:crypto";
import { Database } from "../client.js";
import { computeNextRun } from "../../utils/schedule.js";
import type {
  CreateScheduledTaskOptions,
  ListScheduledTasksOptions,
  RecurrenceRule,
  ScheduledTaskRecord,
  ScheduledTaskStatus,
} from "../../types/schedule.js";

/* -------------------------------------------------------------------------- */
/*                          Scheduled Tasks Repository                        */
/* -------------------------------------------------------------------------- */

type Row = Record<string, unknown>;

export class ScheduledTasks {
  static create(options: CreateScheduledTaskOptions): ScheduledTaskRecord {
    const id = randomUUID();
    const now = new Date().toISOString();
    const nextRunAt = computeNextRun(options.rule, new Date()).toISOString();

    Database.prepare(
      `INSERT INTO scheduled_tasks
        (id, name, prompt, session_id, schedule_type, schedule, status, next_run_at, last_run_at, run_count, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'active', ?, NULL, 0, ?, ?)`,
    ).run(
      id,
      options.name ?? null,
      options.prompt,
      options.sessionId ?? null,
      options.rule.type,
      JSON.stringify(options.rule),
      nextRunAt,
      now,
      now,
    );

    const record = this.find(id);

    if (!record) {
      throw new Error(`Failed to create scheduled task ${id}.`);
    }

    return record;
  }

  static find(id: string): ScheduledTaskRecord | undefined {
    const row = Database.prepare(
      "SELECT * FROM scheduled_tasks WHERE id = ?",
    ).get(id);

    return row ? this.toRecord(row) : undefined;
  }

  static list(options: ListScheduledTasksOptions = {}): ScheduledTaskRecord[] {
    const limit = options.limit ?? 50;
    const offset = options.offset ?? 0;

    const rows = options.status
      ? Database.prepare(
          `SELECT * FROM scheduled_tasks
           WHERE status = ?
           ORDER BY next_run_at ASC
           LIMIT ? OFFSET ?`,
        ).all(options.status, limit, offset)
      : Database.prepare(
          `SELECT * FROM scheduled_tasks
           ORDER BY next_run_at ASC
           LIMIT ? OFFSET ?`,
        ).all(limit, offset);

    return rows.map((row) => this.toRecord(row));
  }

  static listDue(nowIso: string): ScheduledTaskRecord[] {
    const rows = Database.prepare(
      `SELECT * FROM scheduled_tasks
       WHERE status = 'active' AND next_run_at <= ?
       ORDER BY next_run_at ASC`,
    ).all(nowIso);

    return rows.map((row) => this.toRecord(row));
  }

  static setStatus(id: string, status: ScheduledTaskStatus): void {
    Database.prepare(
      "UPDATE scheduled_tasks SET status = ?, updated_at = ? WHERE id = ?",
    ).run(status, new Date().toISOString(), id);
  }

  static setNextRun(id: string, nextRunAt: string): void {
    Database.prepare(
      "UPDATE scheduled_tasks SET next_run_at = ?, updated_at = ? WHERE id = ?",
    ).run(nextRunAt, new Date().toISOString(), id);
  }

  static markRun(
    id: string,
    ranAt: string,
    result: string | null = null,
  ): void {
    Database.prepare(
      `UPDATE scheduled_tasks
     SET last_run_at = ?, run_count = run_count + 1, last_result = ?, updated_at = ?
     WHERE id = ?`,
    ).run(ranAt, result, new Date().toISOString(), id);
  }

  static delete(id: string): boolean {
    const result = Database.prepare(
      "DELETE FROM scheduled_tasks WHERE id = ?",
    ).run(id);

    return Number(result.changes) > 0;
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Private                                  */
  /* -------------------------------------------------------------------------- */

  private static toRecord(row: Row): ScheduledTaskRecord {
    return {
      id: String(row["id"]),
      name: row["name"] === null ? null : String(row["name"]),
      prompt: String(row["prompt"]),
      sessionId: row["session_id"] === null ? null : String(row["session_id"]),
      scheduleType: String(row["schedule_type"]) as RecurrenceRule["type"],
      schedule: JSON.parse(String(row["schedule"])) as RecurrenceRule,
      status: String(row["status"]) as ScheduledTaskStatus,
      nextRunAt: String(row["next_run_at"]),
      lastRunAt:
        row["last_run_at"] === null ? null : String(row["last_run_at"]),
      lastResult: String(row["last_result"]),
      runCount: Number(row["run_count"] ?? 0),
      createdAt: String(row["created_at"]),
      updatedAt: String(row["updated_at"]),
    };
  }
}
