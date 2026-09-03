import { tool } from "@openai/agents";
import { stat } from "fs/promises";
import { z } from "zod";
import { Terminal, TerminalManager } from "../../../integrations/shell.js";

export default tool({
  name: "run_in_terminal",
  description:
    "Run a shell command either synchronously or asynchronously. In sync mode, it waits for completion and returns the output plus exit code. In async mode, it starts a background terminal and returns a terminal ID for later output/input control.",

  parameters: z.object({
    command: z.string().describe("The shell command to execute."),
    workingDirectory: z
      .string()
      .optional()
      .describe(
        "The directory in which to run the command. If omitted, uses the default working directory.",
      ),
    mode: z
      .enum(["sync", "async"])
      .optional()
      .describe(
        "Whether to wait for the command to finish ('sync') or run it in the background ('async'). If omitted, uses the default mode.",
      ),
    timeoutMs: z
      .int()
      .optional()
      .describe(
        "The maximum time to wait for a synchronous command to complete, in milliseconds.",
      ),
  }),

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
        const result = await Terminal.runCommand(trimmedCommand, {
          cwd: workingDirectory ?? undefined,
          timeoutMs: timeoutMs ?? 60_000,
        });

        return {
          success: true,
          data: result,
        };
      }

      const terminal = TerminalManager.createSession(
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
});
