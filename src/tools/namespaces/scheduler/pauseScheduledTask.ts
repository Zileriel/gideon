import { tool } from "@openai/agents";
import { z } from "zod";
import { Scheduler } from "../../../integrations/scheduler.js";

export default tool({
  name: "pause_scheduled_task",
  description:
    "Pause an active scheduled task so it stops firing until resumed.",
  deferLoading: true,

  parameters: z.object({
    taskId: z.string().describe("The scheduled task ID to pause."),
  }),

  execute: async ({ taskId }) => {
    try {
      Scheduler.pause(taskId);
      return { success: true, data: Scheduler.get(taskId) };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
