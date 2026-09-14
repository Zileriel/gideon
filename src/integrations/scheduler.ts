import { ScheduledTasks } from "../db/repositories/scheduledTasks.js";
import { computeNextRun } from "../utils/schedule.js";
import type {
  CreateScheduledTaskOptions,
  ListScheduledTasksOptions,
  ScheduledTaskRecord,
} from "../types/schedule.js";
import { isRateLimitError, openaiError } from "../utils/error.js";

/* -------------------------------------------------------------------------- */
/*                                  Scheduler                                 */
/* -------------------------------------------------------------------------- */

export type ScheduledTaskRunner = (
  task: ScheduledTaskRecord,
) => Promise<string | void> | string | void;

const DEFAULT_POLL_INTERVAL_MS = 15_000;

/**
 * Polls persisted scheduled tasks and fires the ones that are due, via a
 * runner callback registered with {@link Scheduler.setRunner}. Deliberately
 * has no knowledge of Gideon/agents — the caller (e.g. `index.ts`) wires the
 * runner up to `Gideon.run`.
 */
export class Scheduler {
  private static runner: ScheduledTaskRunner | null = null;
  private static timer: NodeJS.Timeout | null = null;
  private static readonly inFlight = new Set<string>();

  /* -------------------------------------------------------------------------- */
  /*                                   Lifecycle                                */
  /* -------------------------------------------------------------------------- */

  static setRunner(runner: ScheduledTaskRunner): void {
    this.runner = runner;
  }

  static start(pollIntervalMs = DEFAULT_POLL_INTERVAL_MS): void {
    if (this.timer) return;

    void this.tick();

    this.timer = setInterval(() => void this.tick(), pollIntervalMs);
    this.timer.unref?.();
  }

  static stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Methods                                  */
  /* -------------------------------------------------------------------------- */

  static schedule(options: CreateScheduledTaskOptions): ScheduledTaskRecord {
    return ScheduledTasks.create(options);
  }

  static get(id: string): ScheduledTaskRecord | undefined {
    return ScheduledTasks.find(id);
  }

  static list(options?: ListScheduledTasksOptions): ScheduledTaskRecord[] {
    return ScheduledTasks.list(options);
  }

  static pause(id: string): void {
    const task = this.requireTask(id);

    if (task.status !== "active") {
      throw new Error(`Task "${id}" is not active (status: ${task.status}).`);
    }

    ScheduledTasks.setStatus(id, "paused");
  }

  static resume(id: string): void {
    const task = this.requireTask(id);

    if (task.status !== "paused") {
      throw new Error(`Task "${id}" is not paused (status: ${task.status}).`);
    }

    if (
      task.schedule.type === "once" &&
      new Date(task.nextRunAt).getTime() < Date.now()
    ) {
      ScheduledTasks.setNextRun(id, new Date().toISOString());
    }

    ScheduledTasks.setStatus(id, "active");
  }

  static cancel(id: string): void {
    this.requireTask(id);
    ScheduledTasks.setStatus(id, "cancelled");
  }

  static delete(id: string): boolean {
    return ScheduledTasks.delete(id);
  }

  static async runNow(id: string): Promise<void> {
    const task = this.requireTask(id);
    await this.fire(task);
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Private                                  */
  /* -------------------------------------------------------------------------- */

  private static requireTask(id: string): ScheduledTaskRecord {
    const task = ScheduledTasks.find(id);

    if (!task) {
      throw new Error(`No scheduled task found with id "${id}".`);
    }

    return task;
  }

  private static async tick(): Promise<void> {
    const due = ScheduledTasks.listDue(new Date().toISOString());

    for (const task of due) {
      if (this.inFlight.has(task.id)) continue;

      this.inFlight.add(task.id);

      this.fire(task)
        .catch((error) => {
          if (isRateLimitError(error)) {
            return;
          }

          console.error(
            `Scheduled task "${task.id}" failed:`,
            openaiError(error),
          );
        })
        .finally(() => {
          this.inFlight.delete(task.id);
        });
    }
  }

  private static async fire(task: ScheduledTaskRecord): Promise<void> {
    const scheduledFor = task.nextRunAt;
    let result: string | null = null;

    if (this.runner) {
      const output = await this.runner(task);
      result = typeof output === "string" ? output : null;
    }

    ScheduledTasks.markRun(task.id, new Date().toISOString(), result);

    if (task.schedule.type === "once") {
      ScheduledTasks.setStatus(task.id, "completed");
      return;
    }

    const next = computeNextRun(task.schedule, new Date(scheduledFor));
    ScheduledTasks.setNextRun(task.id, next.toISOString());
  }
}
