import { tool } from "@openai/agents";
import { z } from "zod";
import { Scheduler } from "../../../integrations/scheduler.js";

export default tool({
  name: "delete_scheduled_task",
  description: "Permanently delete a scheduled task's record.",
  deferLoading: true,

  parameters: z.object({
    taskId: z.string().describe("The scheduled task ID to delete."),
  }),

  execute: async ({ taskId }) => {
    try {
      const deleted = Scheduler.delete(taskId);
      return { success: deleted };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
