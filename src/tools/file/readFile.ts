import { createReadStream } from "fs";
import { open, stat } from "fs/promises";
import readline from "readline";
import type { CustomTool } from "../../types/tool.js";

const DEFAULT_LIMIT = 200;
const MAX_LIMIT = 2000;
const BINARY_SNIFF_BYTES = 8000;

type Arguments = {
  path: string;
  offset?: number | null;
  limit?: number | null;
};

/**
 * Cheap binary-file detector: reads a small chunk from the start of the file
 * and checks for NUL bytes, which text files essentially never contain.
 * Avoids streaming megabytes of a binary blob through readline just to fail.
 */
async function looksBinary(filePath: string): Promise<boolean> {
  const handle = await open(filePath, "r");
  try {
    const buffer = Buffer.alloc(BINARY_SNIFF_BYTES);
    const { bytesRead } = await handle.read(buffer, 0, BINARY_SNIFF_BYTES, 0);
    for (let i = 0; i < bytesRead; i++) {
      if (buffer[i] === 0) return true;
    }
    return false;
  } finally {
    await handle.close();
  }
}

export const readFile: CustomTool<Arguments> = {
  type: "function",
  name: "read_file",
  description:
    "Read the text contents of a file. Returns up to 200 lines by default (max 2000). " +
    "Use `offset` and `limit` to page through large files instead of reading them all at once.",

  strict: true,

  parameters: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Absolute path of the file to read.",
      },
      offset: {
        type: ["integer", "null"],
        description:
          "1-based line number to start reading from. Defaults to 1 (start of file). " +
          "Use with `limit` to page through a large file, e.g. offset=201 to continue after the first 200 lines.",
      },
      limit: {
        type: ["integer", "null"],
        description: `Maximum number of lines to return, starting at \`offset\`. Defaults to ${DEFAULT_LIMIT}, capped at ${MAX_LIMIT}.`,
      },
    },
    required: ["path", "offset", "limit"],
    additionalProperties: false,
  },

  execute: async ({ path: filePath, offset, limit }) => {
    try {
      const stats = await stat(filePath);

      if (!stats.isFile()) {
        return {
          success: false,
          error: `Not a regular file: "${filePath}"`,
        };
      }

      if (await looksBinary(filePath)) {
        return {
          success: false,
          error: `"${filePath}" appears to be a binary file and cannot be read as text.`,
        };
      }

      const startLine = offset && offset > 0 ? Math.floor(offset) : 1;
      const requestedLimit =
        limit && limit > 0 ? Math.floor(limit) : DEFAULT_LIMIT;
      const effectiveLimit = Math.min(requestedLimit, MAX_LIMIT);
      const windowEndLine = startLine + effectiveLimit - 1;

      const collected: string[] = [];
      let lastLineSeen = 0;
      let hasMoreAfter = false;

      await new Promise<void>((resolve, reject) => {
        const stream = createReadStream(filePath, { encoding: "utf8" });
        const rl = readline.createInterface({
          input: stream,
          crlfDelay: Infinity,
        });

        let currentLine = 0;
        let settled = false;

        const finish = () => {
          if (settled) return;
          settled = true;
          rl.close();
          stream.destroy();
          resolve();
        };

        rl.on("line", (line) => {
          currentLine++;
          lastLineSeen = currentLine;

          if (currentLine >= startLine && currentLine <= windowEndLine) {
            collected.push(line);
          } else if (currentLine > windowEndLine) {
            hasMoreAfter = true;
            finish();
          }
        });

        rl.on("close", finish);
        rl.on("error", reject);
        stream.on("error", reject);
      });

      const totalLines = hasMoreAfter ? null : lastLineSeen;

      if (startLine > lastLineSeen) {
        return {
          success: true,
          data: "",
          path: filePath,
          startLine,
          endLine: startLine - 1,
          linesReturned: 0,
          totalLines,
          truncated: false,
          fileSizeBytes: stats.size,
          modifiedAt: stats.mtime.toISOString(),
          message: `File only has ${lastLineSeen} line(s); offset ${startLine} is past the end of the file.`,
        };
      }

      const actualEndLine = startLine + collected.length - 1;

      return {
        success: true,
        data: collected.join("\n"),
        path: filePath,
        startLine,
        endLine: actualEndLine,
        linesReturned: collected.length,
        totalLines,
        truncated: hasMoreAfter,
        fileSizeBytes: stats.size,
        modifiedAt: stats.mtime.toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
};
