import { tool } from "@openai/agents";
import { z } from "zod";

import { mouse, Point } from "../../shared/computer.js";

export default tool({
  name: "move",

  description:
    "Move the mouse cursor to a specific screen coordinate without clicking.",

  parameters: z.object({
    x: z.number(),
    y: z.number(),
  }),

  execute: async ({ x, y }) => {
    await mouse.setPosition(new Point(x, y));

    return {
      success: true,
    };
  },
});
