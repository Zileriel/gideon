import { tool } from "@openai/agents";
import { z } from "zod";
import { PlanStore } from "../../../db/stores/plan.js";

export default tool({
  name: "create_task",
  description:
    "Add a task to Gideon's active plan for the current session, so multi-step work stays tracked across turns and survives interruptions.",

  parameters: z.object({
    title: z.string().describe("Short, specific description of the task."),
    notes: z
      .string()
      .optional()
      .describe("Optional detail: context, constraints, sub-steps."),
    status: z
      .enum(["pending", "in_progress", "blocked", "done", "cancelled"])
      .optional()
      .describe("Initial status. Defaults to 'pending'."),
  }),

  execute: async ({ title, notes, status }, runContext) => {
    try {
      const sessionId = (runContext as any)?.context?.sessionId ?? null;

      const task = PlanStore.create({
        title,
        notes: notes ?? null,
        status,
        sessionId,
      });

      return { success: true, data: task };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
