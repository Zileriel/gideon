import { tool } from "@openai/agents";
import { z } from "zod";
import { PlanStore } from "../../../db/stores/plan.js";

export default tool({
  name: "clear_tasks",
  description:
    "Clear all tasks tracked for the current session's plan, e.g. once a multi-step objective is fully complete.",

  parameters: z.object({}),

  execute: async (_input, runContext) => {
    try {
      const sessionId = (runContext as any)?.context?.sessionId ?? null;
      PlanStore.clear(sessionId);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
