import { tool } from "@openai/agents";
import { z } from "zod";
import { PlanStore } from "../../../db/stores/plan.js";

export default tool({
  name: "list_tasks",
  description:
    "List tasks in Gideon's active plan. Defaults to the current session's tasks; set allSessions to see everything ever tracked.",

  parameters: z.object({
    status: z
      .enum(["pending", "in_progress", "blocked", "done", "cancelled"])
      .optional()
      .describe("Only return tasks with this status."),
    allSessions: z
      .boolean()
      .optional()
      .describe(
        "If true, list tasks across all sessions instead of just the current one.",
      ),
  }),

  execute: async ({ status, allSessions }, runContext) => {
    try {
      const sessionId = (runContext as any)?.context?.sessionId ?? null;

      const tasks = PlanStore.list({
        status,
        sessionId,
        includeAllSessions: allSessions ?? false,
      });

      return { success: true, data: tasks };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
