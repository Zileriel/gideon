import { tool } from "@openai/agents";
import { z } from "zod";

import { mouse, Button, Point, straightTo } from "../../shared/computer.js";

export default tool({
  name: "drag",

  description: "Drag the mouse along a path of screen coordinates.",

  parameters: z.object({
    path: z
      .array(z.tuple([z.number(), z.number()]))
      .min(2)
      .describe("A sequence of [x, y] coordinates describing the drag path."),
  }),

  execute: async ({ path }) => {
    if (path.length < 2) {
      throw new Error("Drag path must contain at least two points.");
    }

    const first = path[0];
    if (!first) {
      throw new Error("Drag path must contain at least two points.");
    }

    await mouse.setPosition(new Point(first[0], first[1]));

    await mouse.pressButton(Button.LEFT);

    try {
      for (const point of path.slice(1)) {
        await mouse.move(straightTo(new Point(point[0], point[1])));
      }
    } finally {
      await mouse.releaseButton(Button.LEFT);
    }

    return {
      success: true,
    };
  },
});
