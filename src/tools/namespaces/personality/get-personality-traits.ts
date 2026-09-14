import { tool } from "@openai/agents";
import { z } from "zod";
import { PersonalityStore } from "../../../db/stores/personality.js";

export default tool({
  name: "get_personality_traits",
  description:
    "List Gideon's current personality traits: name, current value (0-1), default value, and the spectrum it's measured on (e.g. 'concise' <-> 'detailed').",
  deferLoading: true,
  parameters: z.object({}),

  execute: async () => {
    try {
      return { success: true, data: PersonalityStore.list() };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
