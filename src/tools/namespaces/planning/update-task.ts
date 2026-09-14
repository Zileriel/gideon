import { tool } from "@openai/agents";
import { z } from "zod";
import { PlanStore } from "../../../db/stores/plan.js";

export default tool({
  name: "update_task",
  description:
    "Update a task's status, title, or notes as work progresses — e.g. moving it pending -> in_progress -> done (or blocked/cancelled).",

  parameters: z.object({
    taskId: z.string().describe("The task ID to update."),
    status: z
      .enum(["pending", "in_progress", "blocked", "done", "cancelled"])
      .optional(),
    title: z.string().optional().describe("New title, if it needs revising."),
    notes: z
      .string()
      .optional()
      .describe("New notes, replacing any existing notes."),
  }),

  execute: async ({ taskId, status, title, notes }) => {
    try {
      if (status) {
        PlanStore.updateStatus(taskId, status);
      }

      const task =
        title !== undefined || notes !== undefined
          ? PlanStore.update(taskId, { title, notes })
          : PlanStore.list({ includeAllSessions: true }).find(
              (t) => t.id === taskId,
            );

      if (!task) {
        return { success: false, error: `No task found with id "${taskId}".` };
      }

      return { success: true, data: task };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
