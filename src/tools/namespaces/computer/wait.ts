import { tool } from "@openai/agents";
import { z } from "zod";

export default tool({
  name: "wait",

  description: "Wait for a specified amount of time before continuing.",

  parameters: z.object({
    milliseconds: z.number().min(0).default(1000),
  }),

  execute: async ({ milliseconds }) => {
    await new Promise((resolve) => setTimeout(resolve, milliseconds));

    return {
      success: true,
    };
  },
});
