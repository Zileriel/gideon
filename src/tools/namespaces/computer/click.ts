import { tool } from "@openai/agents";
import { success, z } from "zod";

import { mouse, Point, resolveButton } from "../../shared/computer.js";

export default tool({
  name: "click",

  description: "Click at a specific screen coordinate.",

  parameters: z.object({
    x: z.number().describe("Horizontal screen coordinate."),
    y: z.number().describe("Vertical screen coordinate."),

    button: z
      .enum(["left", "right", "middle"])
      .optional()
      .describe("Mouse button to click."),
  }),

  execute: async ({ x, y, button }) => {
    await mouse.setPosition(new Point(x, y));

    await mouse.click(resolveButton(button));

    return {
      success: true,
    };
  },
});
