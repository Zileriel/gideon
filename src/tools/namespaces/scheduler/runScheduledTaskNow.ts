import { tool } from "@openai/agents";
import { z } from "zod";
import { Scheduler } from "../../../integrations/scheduler.js";

export default tool({
  name: "run_scheduled_task_now",
  description:
    "Trigger a scheduled task immediately, out of band, without waiting for its next scheduled time. Recurring tasks still advance to their next occurrence afterward.",
  deferLoading: true,

  parameters: z.object({
    taskId: z.string().describe("The scheduled task ID to run now."),
  }),

  execute: async ({ taskId }) => {
    try {
      await Scheduler.runNow(taskId);
      return { success: true, data: Scheduler.get(taskId) };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
