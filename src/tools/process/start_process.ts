import { spawn } from "child_process";
import { stat } from "fs/promises";
import type { CustomTool } from "../../types/tool.js";

const SPAWN_ERROR_GRACE_MS = 250;

type Arguments = {
  command: string;
  arguments?: string;
  workingDirectory?: string;
};

export const startProcess: CustomTool<Arguments> = {
  type: "function",
  name: "start_process",
  description:
    "Start a process on the Windows computer and return its process ID. " +
    "The process is started detached and in the background; this tool does not wait for it to finish " +
    "and does not capture its output. Use for launching applications or long-running/background commands.",

  strict: true,

  parameters: {
    type: "object",
    properties: {
      command: {
        type: "string",
        description: "Executable path or command to start.",
      },
      arguments: {
        type: ["string", "null"],
        description:
          "Optional command-line arguments, as they would be typed after the command in a shell.",
      },
      workingDirectory: {
        type: ["string", "null"],
        description: "Optional absolute working directory.",
      },
    },
    required: ["command", "arguments", "workingDirectory"],
    additionalProperties: false,
  },

  execute: async ({
    command,
    arguments: processArguments,
    workingDirectory,
  }) => {
    const trimmedCommand = command.trim();

    if (!trimmedCommand) {
      return { success: false, error: "Command cannot be empty." };
    }

    let cwd: string | undefined;

    if (workingDirectory) {
      try {
        const stats = await stat(workingDirectory);
        if (!stats.isDirectory()) {
          return {
            success: false,
            error: `Working directory is not a directory: "${workingDirectory}"`,
          };
        }
        cwd = workingDirectory;
      } catch {
        return {
          success: false,
          error: `Working directory does not exist: "${workingDirectory}"`,
        };
      }
    }

    const fullCommand = processArguments
      ? `${trimmedCommand} ${processArguments}`
      : trimmedCommand;

    try {
      const pid = await new Promise<number>((resolve, reject) => {
        const child = spawn(fullCommand, {
          cwd,
          shell: true,
          detached: true,
          stdio: "ignore",
          windowsHide: false,
        });

        let settled = false;
        const timer = setTimeout(() => {
          if (settled) return;
          settled = true;
          child.removeListener("error", onError);
          if (child.pid === undefined) {
            reject(new Error("Process failed to start (no PID was assigned)."));
          } else {
            resolve(child.pid);
          }
        }, SPAWN_ERROR_GRACE_MS);

        const onError = (err: Error) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(err);
        };

        child.once("error", onError);

        child.unref();
      });

      return {
        success: true,
        pid,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
};
