import { tool } from "@openai/agents";
import { z } from "zod";
import { PersonalityStore } from "../../../db/stores/personality.js";

export default tool({
  name: "add_personality_trait",
  description:
    "Add a brand new personality trait Gideon has decided is worth tracking, with its own spectrum labels.",

  parameters: z.object({
    name: z.string().describe("A short, lowercase trait name, e.g. 'empathy'."),
    value: z
      .number()
      .min(0)
      .max(1)
      .default(0.5)
      .describe("Starting value, 0 to 1."),
    spectrumLow: z.string().describe("Label for the 0 end, e.g. 'reserved'."),
    spectrumHigh: z
      .string()
      .describe("Label for the 1 end, e.g. 'expressive'."),
  }),

  execute: async ({ name, value, spectrumLow, spectrumHigh }) => {
    try {
      return {
        success: true,
        data: PersonalityStore.addTrait(name, value, [
          spectrumLow,
          spectrumHigh,
        ]),
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
