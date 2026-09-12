import { tool } from "@openai/agents";
import { z } from "zod";
import { Scheduler } from "../../../integrations/scheduler.js";

export default tool({
  name: "list_scheduled_tasks",
  description: "List scheduled tasks, optionally filtered by status.",
  deferLoading: true,

  parameters: z.object({
    status: z
      .enum(["active", "paused", "completed", "cancelled"])
      .optional()
      .describe("Only return tasks with this status."),
    limit: z
      .number()
      .int()
      .min(1)
      .optional()
      .describe("Maximum number of tasks to return."),
    offset: z.number().int().min(0).optional(),
  }),

  execute: async ({ status, limit, offset }) => {
    try {
      return {
        success: true,
        data: Scheduler.list({ status, limit, offset }),
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
