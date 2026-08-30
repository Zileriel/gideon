import type { CustomTool, Tool } from "../../types/tool.js";
import fs from "fs/promises";
import path from "path";

type Arguments = {
  source: string;
  destination: string;
};

export const copy: CustomTool<Arguments> = {
  type: "function",
  name: "copy",
  description: "Copy a file or directory to another path.",

  strict: true,

  parameters: {
    type: "object",
    properties: {
      source: {
        type: "string",
        description: "Absolute path of the file or directory to copy.",
      },
      destination: {
        type: "string",
        description: "Absolute destination path.",
      },
    },
    required: ["source", "destination"],
    additionalProperties: false,
  },

  execute: async ({ source, destination }) => {
    try {
      await fs.cp(source, destination, { recursive: true });

      return {
        success: true,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
};
