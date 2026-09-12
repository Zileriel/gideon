import { tool } from "@openai/agents";
import { z } from "zod";
import { Scheduler } from "../../../integrations/scheduler.js";

export default tool({
  name: "resume_scheduled_task",
  description: "Resume a previously paused scheduled task.",
  deferLoading: true,

  parameters: z.object({
    taskId: z.string().describe("The scheduled task ID to resume."),
  }),

  execute: async ({ taskId }) => {
    try {
      Scheduler.resume(taskId);
      return { success: true, data: Scheduler.get(taskId) };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
