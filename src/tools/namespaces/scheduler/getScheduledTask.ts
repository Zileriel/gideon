import { tool } from "@openai/agents";
import { z } from "zod";
import { Scheduler } from "../../../integrations/scheduler.js";

export default tool({
  name: "get_scheduled_task",
  description: "Fetch a single scheduled task by ID.",
  deferLoading: true,

  parameters: z.object({
    taskId: z.string().describe("The scheduled task ID to fetch."),
  }),

  execute: async ({ taskId }) => {
    const task = Scheduler.get(taskId);

    if (!task) {
      return {
        success: false,
        error: `No scheduled task found with id "${taskId}".`,
      };
    }

    return { success: true, data: task };
  },
});
