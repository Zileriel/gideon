import { Tasks } from "../repositories/tasks.js";
import type {
  CreateTaskOptions,
  ListTasksOptions,
  TaskRecord,
  TaskStatus,
} from "../../types/task.js";

export class PlanStore {
  static create(options: CreateTaskOptions): TaskRecord {
    return Tasks.create(options);
  }

  static list(options?: ListTasksOptions): TaskRecord[] {
    return Tasks.list(options);
  }

  static updateStatus(id: string, status: TaskStatus): TaskRecord | undefined {
    Tasks.updateStatus(id, status);
    return Tasks.find(id);
  }

  static update(
    id: string,
    patch: { title?: string; notes?: string | null },
  ): TaskRecord | undefined {
    Tasks.update(id, patch);
    return Tasks.find(id);
  }

  static delete(id: string): boolean {
    return Tasks.delete(id);
  }

  static clear(sessionId: string | null): void {
    Tasks.clear(sessionId);
  }
}
