import { tool } from "@openai/agents";
import { z } from "zod";
import { Scheduler } from "../../../integrations/scheduler.js";

export default tool({
  name: "cancel_scheduled_task",
  description:
    "Cancel a scheduled task. The record is kept (marked 'cancelled') for history; use delete_scheduled_task to remove it entirely.",
  deferLoading: true,

  parameters: z.object({
    taskId: z.string().describe("The scheduled task ID to cancel."),
  }),

  execute: async ({ taskId }) => {
    try {
      Scheduler.cancel(taskId);
      return { success: true, data: Scheduler.get(taskId) };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
