import { tool } from "@openai/agents";
import { success, z } from "zod";

import { mouse, Button, Point, straightTo } from "../../shared/computer.js";

export default tool({
  name: "drag",

  description: "Drag the mouse along a path of screen coordinates.",

  parameters: z.object({
    path: z
      .array(z.object({ x: z.number(), y: z.number() }))
      .min(2)
      .describe("A sequence of {x, y} coordinates describing the drag path."),
  }),

  execute: async ({ path }) => {
    const [first, ...rest] = path;

    await mouse.setPosition(new Point(first!.x, first!.y));
    await mouse.pressButton(Button.LEFT);

    try {
      for (const point of rest) {
        await mouse.move(straightTo(new Point(point.x, point.y)));
      }
    } finally {
      await mouse.releaseButton(Button.LEFT);
    }

    return {
      success: true,
    };
  },
});
