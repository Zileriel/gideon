import { execFile } from "child_process";
import { promisify } from "util";
import type { CustomTool } from "../../types/tool.js";

const execFileAsync = promisify(execFile);

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;
const TASKLIST_MAX_BUFFER = 10 * 1024 * 1024;

type ProcessInfo = {
  name: string;
  pid: number;
  sessionName: string;
  sessionNumber: number;
  memoryKB: number | null;
};

type Arguments = {
  filter?: string;
  offset?: number;
  limit?: number;
};

/**
 * Parses a single CSV line as produced by `tasklist /FO CSV`, handling
 * double-quoted fields (tasklist always quotes every field, so this is
 * simpler than a general-purpose CSV parser needs to be).
 */
function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (inQuotes) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      fields.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  fields.push(current);
  return fields;
}

function parseMemoryKB(raw: string): number | null {
  const digitsOnly = raw.replace(/[^\d]/g, "");
  if (!digitsOnly) return null;
  return Number.parseInt(digitsOnly, 10);
}

export const listProcesses: CustomTool<Arguments> = {
  type: "function",
  name: "list_processes",
  description:
    "List running processes on the Windows computer, with their PID and memory usage. " +
    `Returns up to ${DEFAULT_LIMIT} processes by default (max ${MAX_LIMIT}); use offset/limit to page through the rest, ` +
    "and `filter` to narrow by process name.",

  strict: true,

  parameters: {
    type: "object",
    properties: {
      filter: {
        type: ["string", "null"],
        description:
          'Optional case-insensitive substring to filter process names by, e.g. "chrome" matches "chrome.exe".',
      },
      offset: {
        type: ["integer", "null"],
        description:
          "0-based index of the first process to return, after sorting by name. Defaults to 0.",
      },
      limit: {
        type: ["integer", "null"],
        description: `Maximum number of processes to return. Defaults to ${DEFAULT_LIMIT}, capped at ${MAX_LIMIT}.`,
      },
    },
    required: ["filter", "offset", "limit"],
    additionalProperties: false,
  },

  async execute(args) {
    try {
      const { stdout } = await execFileAsync(
        "tasklist",
        ["/FO", "CSV", "/NH"],
        {
          windowsHide: true,
          maxBuffer: TASKLIST_MAX_BUFFER,
        },
      );

      const lines = stdout
        .split(/\r?\n/)
        .filter((line) => line.trim().length > 0);

      let processes: ProcessInfo[] = lines.map((line) => {
        const [name, pidStr, sessionName, sessionNumberStr, memoryRaw] =
          parseCsvLine(line);
        return {
          name: name ?? "",
          pid: Number.parseInt(pidStr ?? "", 10),
          sessionName: sessionName ?? "",
          sessionNumber: Number.parseInt(sessionNumberStr ?? "", 10),
          memoryKB: memoryRaw ? parseMemoryKB(memoryRaw) : null,
        };
      });

      if (args.filter && args.filter.trim()) {
        const needle = args.filter.trim().toLowerCase();
        processes = processes.filter((p) =>
          p.name.toLowerCase().includes(needle),
        );
      }

      processes.sort((a, b) => a.name.localeCompare(b.name) || a.pid - b.pid);

      const totalMatched = processes.length;
      const startIndex =
        args.offset && args.offset > 0 ? Math.floor(args.offset) : 0;
      const requestedLimit =
        args.limit && args.limit > 0 ? Math.floor(args.limit) : DEFAULT_LIMIT;
      const effectiveLimit = Math.min(requestedLimit, MAX_LIMIT);
      const window = processes.slice(startIndex, startIndex + effectiveLimit);

      return {
        success: true,
        data: window,
        totalMatched,
        startIndex,
        returned: window.length,
        truncated: startIndex + window.length < totalMatched,
      };
    } catch (error) {
      const code = (error as NodeJS.ErrnoException)?.code;
      if (code === "ENOENT") {
        return {
          success: false,
          error: "tasklist was not found. This tool only works on Windows.",
        };
      }
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
};
