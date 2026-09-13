import { tool } from "@openai/agents";
import z from "zod";
import OpenAI from "../../integrations/openai.js";
import { IMAGE_GENERATION_MODEL } from "../../config.js";

export default tool({
  name: "generate_image",
  description:
    "Generates an image from text and saves it on the user's computer.",

  parameters: z.object({
    prompt: z.string().describe("Image description."),
    model: z
      .enum(["gpt-image-2.5-flare", "gpt-image-2.5-sunburst"])
      .optional()
      .default(IMAGE_GENERATION_MODEL).describe(`
      Use gpt-image-2.5-flare for most image-generation requests.

      Use gpt-image-2.5-sunburst when Gideon needs to:

      - Edit an existing image precisely
      - Preserve details from a reference image
      - Make complex localized edits
      - Prioritize quality/control over speed
      `),
  }),

  execute: async ({ prompt, model }) => {
    return await OpenAI.generateImage(prompt, model);
  },
});
