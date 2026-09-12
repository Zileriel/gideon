import { tool } from "@openai/agents";
import { z } from "zod";
import screenshotDesktop from "screenshot-desktop";

export default tool({
  name: "screenshot",

  description:
    "Capture a screenshot of the user's desktop. Use this to inspect the current screen before interacting with the computer.",

  parameters: z.object({}),

  execute: async () => {
    const buffer = await screenshotDesktop({
      format: "png",
    });

    return {
      image: buffer.toString("base64"),
    };
  },
});
