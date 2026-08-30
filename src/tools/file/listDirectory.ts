import type { CustomTool } from "../../types/tool.js";
import fs from "fs/promises";
import path from "path";

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 500;

type DirectoryEntry = {
  name: string;
  type: "file" | "directory" | "symlink" | "other";
  size?: number;
  modified?: string;
};

type Arguments = {
  path: string;
  offset?: number | null;
  limit?: number | null;
};

function classify(entry: import("fs").Dirent): DirectoryEntry["type"] {
  if (entry.isSymbolicLink()) return "symlink";
  if (entry.isDirectory()) return "directory";
  if (entry.isFile()) return "file";
  return "other";
}

export const listDirectory: CustomTool<Arguments> = {
  type: "function",
  name: "list_directory",
  description:
    "List files and directories at a specified path, sorted alphabetically. " +
    `Returns up to ${DEFAULT_LIMIT} entries by default (max ${MAX_LIMIT}); use offset/limit to page through very large directories.`,

  strict: true,

  parameters: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "An absolute path",
      },
      offset: {
        type: ["integer", "null"],
        description:
          "0-based index of the first entry to return, after sorting alphabetically. Defaults to 0.",
      },
      limit: {
        type: ["integer", "null"],
        description: `Maximum number of entries to return. Defaults to ${DEFAULT_LIMIT}, capped at ${MAX_LIMIT}.`,
      },
    },
    required: ["path", "offset", "limit"],
    additionalProperties: false,
  },

  async execute(args) {
    const directoryPath = args.path.trim();
    const startIndex =
      args.offset && args.offset > 0 ? Math.floor(args.offset) : 0;
    const requestedLimit =
      args.limit && args.limit > 0 ? Math.floor(args.limit) : DEFAULT_LIMIT;
    const effectiveLimit = Math.min(requestedLimit, MAX_LIMIT);

    try {
      const entries = await fs.readdir(directoryPath, { withFileTypes: true });
      entries.sort((a, b) => a.name.localeCompare(b.name));

      const totalEntries = entries.length;
      const window = entries.slice(startIndex, startIndex + effectiveLimit);

      const result: DirectoryEntry[] = [];

      for (const entry of window) {
        const entryPath = path.join(directoryPath, entry.name);
        const type = classify(entry);
        const item: DirectoryEntry = { name: entry.name, type };

        if (type === "file" || type === "directory") {
          try {
            const stats = await fs.stat(entryPath);
            item.size = stats.size;
            item.modified = stats.mtime.toISOString();
          } catch {
            // Ignore metadata errors (e.g. permission denied) and keep the entry.
          }
        }

        result.push(item);
      }

      return {
        success: true,
        data: result,
        path: directoryPath,
        totalEntries,
        startIndex,
        returned: result.length,
        truncated: startIndex + result.length < totalEntries,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
};
