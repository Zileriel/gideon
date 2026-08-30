import AI from "../../core/openai.js";
import type { CustomTool } from "../../types/tool.js";

type Arguments = {
  prompt: string;
};

export const generateImage: CustomTool<Arguments> = {
  type: "function",
  name: "generate_image",
  description:
    "Generates an image from a detailed text description. Use this when the user asks to create, draw, design, visualize, or generate an image.",

  strict: true,

  parameters: {
    type: "object",
    properties: {
      prompt: {
        type: "string",
        description:
          "A detailed description of the image to generate, including the subject, composition, style, lighting, colors, environment, and other relevant visual details.",
      },
    },
    required: ["prompt"],
    additionalProperties: false,
  },

  async execute(args) {
    const prompt = args.prompt;

    if (!prompt) {
      return {
        success: false,
        error: "Prompt cannot be empty.",
      };
    }

    try {
      const image = await AI.generateImage(prompt.trim());

      return {
        success: true,
        data: image.data,
        url: image.url,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to generate image.",
      };
    }
  },
};
