import { tool } from "@openai/agents";
import { z } from "zod";

import { keyboard } from "../../shared/computer.js";

export default tool({
  name: "type",

  description:
    "Type text using the keyboard into the currently focused application or input field.",

  parameters: z.object({
    text: z.string().describe("The text to type."),
  }),

  execute: async ({ text }) => {
    await keyboard.type(text);

    return {
      success: true,
    };
  },
});
