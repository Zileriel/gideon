import { stat } from "fs/promises";
import type { CustomTool } from "../../types/tool.js";
import { createSession, runCommandSync } from "../../core/terminal.js";

type Arguments = {
  command: string;
  workingDirectory?: string | null;
  mode?: "sync" | "async" | null;
  timeoutMs?: number | null;
};

export const runInTerminal: CustomTool<Arguments> = {
  type: "function",
  name: "run_in_terminal",
  description:
    "Run a shell command either synchronously or asynchronously. In sync mode, it waits for completion and returns the output plus exit code. In async mode, it starts a background terminal and returns a terminal ID for later output/input control.",

  strict: true,

  parameters: {
    type: "object",
    properties: {
      command: {
        type: "string",
        description: "The command line to execute.",
      },
      workingDirectory: {
        type: ["string", "null"],
        description:
          "Optional absolute working directory to run the command in.",
      },
      mode: {
        type: ["string", "null"],
        description:
          "Whether to run the command synchronously ('sync') or asynchronously ('async'). Defaults to 'sync' for short commands and 'async' for long-running tasks.",
      },
      timeoutMs: {
        type: ["integer", "null"],
        description:
          "Optional timeout in milliseconds for sync execution. Ignored in async mode.",
      },
    },
    required: ["command", "workingDirectory", "mode", "timeoutMs"],
    additionalProperties: false,
  },

  async execute({ command, workingDirectory, mode, timeoutMs }) {
    const trimmedCommand = command.trim();

    if (!trimmedCommand) {
      return { success: false, error: "Command cannot be empty." };
    }

    if (workingDirectory) {
      try {
        const stats = await stat(workingDirectory);
        if (!stats.isDirectory()) {
          return {
            success: false,
            error: `Working directory is not a directory: "${workingDirectory}"`,
          };
        }
      } catch {
        return {
          success: false,
          error: `Working directory does not exist: "${workingDirectory}"`,
        };
      }
    }

    try {
      const effectiveMode = mode ?? "sync";

      if (effectiveMode === "sync") {
        const result = await runCommandSync(
          trimmedCommand,
          workingDirectory ?? undefined,
          timeoutMs ?? 60_000,
        );

        return {
          success: true,
          data: result,
        };
      }

      const terminal = createSession(
        trimmedCommand,
        workingDirectory ?? undefined,
      );

      return {
        success: true,
        data: {
          terminalId: terminal.id,
          status: terminal.status,
          exitCode: terminal.exitCode,
          signal: terminal.signal,
          pid: terminal.pid,
          command: terminal.command,
          cwd: terminal.cwd,
          startedAt: terminal.startedAt,
          finishedAt: terminal.finishedAt,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
};
