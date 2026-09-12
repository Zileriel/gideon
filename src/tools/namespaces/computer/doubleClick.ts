// tools/computer/doubleClick.ts

import { tool } from "@openai/agents";
import { z } from "zod";

import { mouse, Button, Point } from "../../shared/computer.js";

export default tool({
  name: "double_click",

  description: "Double-click at a specific screen coordinate.",

  parameters: z.object({
    x: z.number(),
    y: z.number(),
  }),

  execute: async ({ x, y }) => {
    await mouse.setPosition(new Point(x, y));

    await mouse.doubleClick(Button.LEFT);

    return {
      success: true,
    };
  },
});
