import { tool } from "@openai/agents";
import { z } from "zod";
import { PersonalityStore } from "../../../db/stores/personality.js";

export default tool({
  name: "reset_personality_trait",
  description: "Reset a personality trait back to its default value.",
  deferLoading: true,

  parameters: z.object({
    name: z.string().describe("The trait name to reset."),
  }),

  execute: async ({ name }) => {
    try {
      return { success: true, data: PersonalityStore.resetTrait(name) };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
