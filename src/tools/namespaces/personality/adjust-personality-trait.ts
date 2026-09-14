import { tool } from "@openai/agents";
import { z } from "zod";
import { PersonalityStore } from "../../../db/stores/personality.js";

export default tool({
  name: "adjust_personality_trait",
  description:
    "Nudge an existing personality trait by a relative amount (clamped to 0-1). Prefer this over set_personality_trait for small, evidence-based drift based on how a conversation is actually going.",

  parameters: z.object({
    name: z.string().describe("The trait name, e.g. 'verbosity'."),
    amount: z
      .number()
      .min(-1)
      .max(1)
      .describe(
        "Delta to apply, e.g. 0.05 for a slight nudge, -0.1 to pull back.",
      ),
  }),

  execute: async ({ name, amount }) => {
    try {
      return {
        success: true,
        data: PersonalityStore.adjustTrait(name, amount),
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
