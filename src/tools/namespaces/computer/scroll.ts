// tools/computer/scroll.ts

import { tool } from "@openai/agents";
import { z } from "zod";

import { mouse, Point } from "../../shared/computer.js";

export default tool({
  name: "scroll",

  description: "Scroll at a specific screen position.",

  parameters: z.object({
    x: z.number(),
    y: z.number(),

    scrollX: z.number().default(0),

    scrollY: z.number().default(0),
  }),

  execute: async ({ x, y, scrollX, scrollY }) => {
    await mouse.setPosition(new Point(x, y));

    if (scrollY > 0) {
      await mouse.scrollDown(scrollY);
    } else if (scrollY < 0) {
      await mouse.scrollUp(-scrollY);
    }

    if (scrollX > 0) {
      await mouse.scrollRight(scrollX);
    } else if (scrollX < 0) {
      await mouse.scrollLeft(-scrollX);
    }

    return {
      success: true,
    };
  },
});
