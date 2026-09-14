import { tool } from "@openai/agents";
import { z } from "zod";
import { PersonalityStore } from "../../../db/stores/personality.js";

export default tool({
  name: "set_personality_trait",
  description:
    "Set an existing personality trait to an absolute value between 0 and 1 (0 = the spectrum's low end, 1 = the high end). Persists across sessions and restarts. Prefer this for explicit, direct instructions about how to behave.",

  parameters: z.object({
    name: z.string().describe("The trait name, e.g. 'humor' or 'directness'."),
    value: z.number().min(0).max(1).describe("New value, 0 to 1."),
  }),

  execute: async ({ name, value }) => {
    try {
      return { success: true, data: PersonalityStore.setTrait(name, value) };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
