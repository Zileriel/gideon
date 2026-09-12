import { tool } from "@openai/agents";
import { z } from "zod";

import { keyboard, resolveKey } from "../../shared/computer.js";

type Key = NonNullable<ReturnType<typeof resolveKey>>;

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
    const resolved = keys
      .map(resolveKey)
      .filter((key): key is Key => key !== undefined);

    if (resolved.length === 0) {
      return {
        success: false,
      };
    }

    if (resolved.length === 1) {
      const key = resolved[0]!;

      await keyboard.pressKey(key);
      await keyboard.releaseKey(key);

      return {
        success: true,
      };
    }

    for (const key of resolved) {
      await keyboard.pressKey(key);
    }

    for (const key of [...resolved].reverse()) {
      await keyboard.releaseKey(key);
    }

    return {
      success: true,
    };
  },
});
