import { tool } from "@openai/agents";
import { z } from "zod";
import { PlanStore } from "../../../db/stores/plan.js";

export default tool({
  name: "delete_task",
  description: "Permanently remove a task from the plan.",

  parameters: z.object({
    taskId: z.string().describe("The task ID to delete."),
  }),

  execute: async ({ taskId }) => {
    try {
      return { success: PlanStore.delete(taskId) };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
