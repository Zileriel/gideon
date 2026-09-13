import { tool } from "@openai/agents";
import { z } from "zod";

import { keyboard, resolveKey } from "../../shared/computer.js";

export default tool({
  name: "keypress",

  description:
    "Press one or more keyboard keys. Multiple keys are pressed together as a keyboard shortcut.",

  parameters: z.object({
    keys: z
      .array(z.string())
      .min(1)
      .describe(
        "Keys to press. Examples: ['enter'], ['ctrl', 'c'], ['alt', 'tab'].",
      ),
  }),

  execute: async ({ keys }) => {
    const resolved = keys.map(resolveKey);

    const last = resolved[resolved.length - 1];
    if (resolved.length === 1 && last !== undefined) {
      await keyboard.pressKey(last);
      await keyboard.releaseKey(last);
      return;
    }

    for (const key of resolved) await keyboard.pressKey(key);
    for (const key of [...resolved].reverse()) await keyboard.releaseKey(key);

    return {
      success: true,
    };
  },
});
