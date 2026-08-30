import { stat } from "fs/promises";
import type { CustomTool } from "../../types/tool.js";
import { createSession } from "../../core/terminal.js";

type Arguments = {
  command: string;
  workingDirectory?: string;
};

export const runInTerminal: CustomTool<Arguments> = {
  type: "function",
  name: "run_in_terminal",
  description:
    "Execute a command in a new terminal session and return immediately with a terminal ID. " +
    "The command keeps running in the background — it does not block and its output is not returned here. " +
    "Use get_terminal_output to read what it produces, send_to_terminal to send it input, " +
    "and kill_terminal to stop it.",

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
    },
    required: ["command", "workingDirectory"],
    additionalProperties: false,
  },

  async execute({ command, workingDirectory }) {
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
      const terminal = createSession(
        trimmedCommand,
        workingDirectory ?? undefined,
      );
      return { success: true, terminal };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
};
