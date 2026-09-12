import { tool } from "@openai/agents";
import { z } from "zod";
import { Scheduler } from "../../../integrations/scheduler.js";
import type { RecurrenceRule } from "../../../types/schedule.js";

const timeOfDaySchema = z.object({
  hour: z
    .number()
    .int()
    .min(0)
    .max(23)
    .describe("Hour of day, 0-23, in the system's local timezone."),
  minute: z
    .number()
    .int()
    .min(0)
    .max(59)
    .default(0)
    .describe("Minute of the hour, 0-59."),
});

type ScheduleTaskInput = {
  type: "once" | "recurring";
  runAt?: string;
  delayMinutes?: number;
  unit?: "minutes" | "hours" | "days" | "weeks" | "months";
  every: number;
  at?: { hour: number; minute: number };
  daysOfWeek?: number[];
  dayOfMonth?: number;
};

function buildRule(input: ScheduleTaskInput): RecurrenceRule {
  if (input.type === "once") {
    if (input.runAt) {
      const at = new Date(input.runAt);

      if (Number.isNaN(at.getTime())) {
        throw new Error(`Invalid runAt datetime: "${input.runAt}".`);
      }

      return { type: "once", at: at.toISOString() };
    }

    if (input.delayMinutes !== undefined) {
      const at = new Date(Date.now() + input.delayMinutes * 60_000);
      return { type: "once", at: at.toISOString() };
    }

    throw new Error("One-off tasks require either 'runAt' or 'delayMinutes'.");
  }

  if (!input.unit) {
    throw new Error("Recurring tasks require a 'unit'.");
  }

  return {
    type: "recurring",
    unit: input.unit,
    every: input.every,
    at: input.at,
    daysOfWeek: input.daysOfWeek,
    dayOfMonth: input.dayOfMonth,
  };
}

export default tool({
  name: "schedule_task",
  description:
    "Schedule a prompt to run automatically, either once or on a recurring basis. " +
    "Examples: 'in 15 minutes' -> type 'once' with delayMinutes 15. " +
    "'every 2 days at 4am' -> type 'recurring', unit 'days', every 2, at {hour: 4, minute: 0}. " +
    "'every tuesday' -> type 'recurring', unit 'weeks', daysOfWeek [2]. " +
    "'every other month' -> type 'recurring', unit 'months', every 2.",

  parameters: z.object({
    prompt: z.string().describe("The prompt to run when the task fires."),
    name: z
      .string()
      .optional()
      .describe("A short human-readable name for the task."),
    sessionId: z
      .string()
      .optional()
      .describe(
        "Optional session ID to run the prompt in, so it shares history with an existing conversation. If omitted, the prompt runs standalone.",
      ),

    type: z
      .enum(["once", "recurring"])
      .describe("Whether the task fires a single time or repeats."),

    runAt: z
      .string()
      .optional()
      .describe(
        "For type 'once': an absolute ISO 8601 datetime to run at. Provide either this or delayMinutes.",
      ),
    delayMinutes: z
      .number()
      .positive()
      .optional()
      .describe(
        "For type 'once': run this many minutes from now, e.g. 15 for 'in 15 minutes'. Provide either this or runAt.",
      ),

    unit: z
      .enum(["minutes", "hours", "days", "weeks", "months"])
      .optional()
      .describe("For type 'recurring': the unit of repetition."),
    every: z
      .number()
      .int()
      .positive()
      .default(1)
      .describe(
        "For type 'recurring': how many units between runs, e.g. 2 for 'every 2 days' or 'every other month'. Defaults to 1.",
      ),
    at: timeOfDaySchema
      .optional()
      .describe(
        "For type 'recurring' with unit 'days', 'weeks', or 'months': the time of day to run at. Defaults to the current time if omitted.",
      ),
    daysOfWeek: z
      .array(z.number().int().min(0).max(6))
      .optional()
      .describe(
        "For type 'recurring' with unit 'weeks': which days to run on (0 = Sunday .. 6 = Saturday), e.g. [2] for 'every tuesday'. Defaults to today's weekday.",
      ),
    dayOfMonth: z
      .number()
      .int()
      .min(1)
      .max(31)
      .optional()
      .describe(
        "For type 'recurring' with unit 'months': which day of the month to run on. Defaults to today's day of month, clamped to the month's length.",
      ),
  }),

  execute: async (input) => {
    try {
      const rule = buildRule(input);

      const task = Scheduler.schedule({
        name: input.name,
        prompt: input.prompt,
        sessionId: input.sessionId,
        rule,
      });

      return { success: true, data: task };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
