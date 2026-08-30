import type { CustomTool } from "../../types/tool.js";
import fs from "fs/promises";

type Arguments = {
  path: string;
};

export const createDirectory: CustomTool<Arguments> = {
  type: "function",
  name: "create_directory",
  description: "Create a directory and any missing parent directories.",

  strict: true,

  parameters: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Absolute path of the directory to create.",
      },
    },
    required: ["path"],
    additionalProperties: false,
  },

  execute: async ({ path }) => {
    try {
      await fs.mkdir(path, { recursive: true });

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
