export type ScheduleUnit = "minutes" | "hours" | "days" | "weeks" | "months";

export type TimeOfDay = {
  hour: number;
  minute: number;
};

export type RecurrenceRule =
  | {
      type: "once";
      at: string;
    }
  | {
      type: "recurring";
      unit: ScheduleUnit;
      every: number;
      at?: TimeOfDay;
      daysOfWeek?: number[];
      dayOfMonth?: number;
    };

export type ScheduledTaskStatus =
  | "active"
  | "paused"
  | "completed"
  | "cancelled";

export type ScheduledTaskRecord = {
  id: string;
  name: string | null;
  prompt: string;
  sessionId: string | null;
  scheduleType: RecurrenceRule["type"];
  schedule: RecurrenceRule;
  status: ScheduledTaskStatus;
  nextRunAt: string;
  lastRunAt: string | null;
  lastResult: string | null;
  runCount: number;
  createdAt: string;
  updatedAt: string;
};

export type CreateScheduledTaskOptions = {
  name?: string | undefined;
  prompt: string;
  sessionId?: string | undefined;
  rule: RecurrenceRule;
};

export type ListScheduledTasksOptions = {
  status?: ScheduledTaskStatus;
  limit?: number;
  offset?: number;
};
