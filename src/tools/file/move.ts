import type { CustomTool } from "../../types/tool.js";
import fs from "fs/promises";
import path from "path";

type Arguments = {
  source: string;
  destination: string;
  overwrite?: boolean | null;
};

export const move: CustomTool<Arguments> = {
  type: "function",
  name: "move",
  description:
    "Move a file or directory to another path. Fails if the destination already exists " +
    "unless `overwrite` is true. Creates missing parent directories for the destination automatically.",

  strict: true,

  parameters: {
    type: "object",
    properties: {
      source: {
        type: "string",
        description: "Absolute path of the file or directory to move.",
      },
      destination: {
        type: "string",
        description: "Absolute destination path.",
      },
      overwrite: {
        type: ["boolean", "null"],
        description:
          "If true, overwrite the destination if it already exists. Defaults to false.",
      },
    },
    required: ["source", "destination", "overwrite"],
    additionalProperties: false,
  },

  execute: async ({ source, destination, overwrite }) => {
    const allowOverwrite = overwrite === true;

    try {
      const resolvedSource = path.resolve(source);
      const resolvedDestination = path.resolve(destination);

      if (resolvedSource === resolvedDestination) {
        return {
          success: false,
          error: "Source and destination are the same path.",
        };
      }

      const sourceWithSep = resolvedSource + path.sep;
      if (resolvedDestination.startsWith(sourceWithSep)) {
        return {
          success: false,
          error: `Cannot move "${source}" into its own subdirectory "${destination}".`,
        };
      }

      if (!allowOverwrite) {
        try {
          await fs.lstat(resolvedDestination);
          return {
            success: false,
            error: `Destination already exists: "${destination}". Pass overwrite: true to replace it.`,
          };
        } catch (err: unknown) {
          const code = (err as NodeJS.ErrnoException)?.code;
          if (code !== "ENOENT") throw err;
        }
      }

      await fs.mkdir(path.dirname(resolvedDestination), { recursive: true });

      if (allowOverwrite) {
        await fs.rm(resolvedDestination, { recursive: true, force: true });
      }

      try {
        await fs.rename(resolvedSource, resolvedDestination);
      } catch (err: unknown) {
        const code = (err as NodeJS.ErrnoException)?.code;
        if (code === "EXDEV") {
          await fs.cp(resolvedSource, resolvedDestination, { recursive: true });
          await fs.rm(resolvedSource, { recursive: true, force: true });
        } else {
          throw err;
        }
      }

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
