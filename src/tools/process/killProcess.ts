import { execFile } from "child_process";
import { promisify } from "util";
import type { CustomTool } from "../../types/tool.js";

const execFileAsync = promisify(execFile);

// ! Windows PIDs that are never safe to kill: 0 is the System Idle Process,
// ! 4 is the System process. Killing either can crash or hang the machine.
const PROTECTED_PIDS = new Set([0, 4]);

type Arguments = {
  pid: number;
  force?: boolean;
  tree?: boolean;
};

export const killProcess: CustomTool<Arguments> = {
  type: "function",
  name: "kill_process",
  description:
    "Terminate a running process on the Windows computer by PID. " +
    "Set `force` to true for a hard kill (like taskkill /F), and `tree` to true to also kill its child processes.",

  strict: true,

  parameters: {
    type: "object",
    properties: {
      pid: {
        type: "integer",
        description: "Process ID to terminate.",
      },
      force: {
        type: ["boolean", "null"],
        description:
          "Forcefully terminate the process (taskkill /F). Defaults to false.",
      },
      tree: {
        type: ["boolean", "null"],
        description:
          "Also terminate any child processes spawned by this process (taskkill /T). Defaults to false.",
      },
    },
    required: ["pid", "force", "tree"],
    additionalProperties: false,
  },

  async execute({ pid, force, tree }) {
    if (!Number.isInteger(pid) || pid < 0) {
      return { success: false, error: `Invalid PID: ${pid}` };
    }

    if (PROTECTED_PIDS.has(pid)) {
      return {
        success: false,
        error: `Refusing to kill PID ${pid}: it's a core Windows system process, and killing it can crash or hang the machine.`,
      };
    }

    if (pid === process.pid) {
      return {
        success: false,
        error: "Refusing to kill the agent's own process.",
      };
    }

    const args = ["/PID", String(pid)];
    if (force) args.push("/F");
    if (tree) args.push("/T");

    try {
      const { stdout } = await execFileAsync("taskkill", args, {
        windowsHide: true,
      });

      return {
        success: true,
        pid,
        message: stdout.trim(),
      };
    } catch (error) {
      const err = error as NodeJS.ErrnoException & {
        code?: number | string;
        stderr?: string;
      };

      if (err.code === "ENOENT") {
        return {
          success: false,
          error: "taskkill was not found. This tool only works on Windows.",
        };
      }

      const exitCode =
        typeof err.code === "number" ? err.code : Number(err.code);
      if (exitCode === 128) {
        return {
          success: false,
          error: `No running process found with PID ${pid}.`,
        };
      }

      const detail =
        err.stderr?.trim() ||
        (error instanceof Error ? error.message : String(error));
      return {
        success: false,
        error: `Failed to kill PID ${pid}: ${detail}`,
      };
    }
  },
};
