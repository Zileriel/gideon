import type { CustomTool } from "../../types/tool.js";
import { killSession } from "../../core/terminal.js";

type Arguments = {
  terminalId: string;
  force?: boolean | null;
};

export const killTerminal: CustomTool<Arguments> = {
  type: "function",
  name: "kill_terminal",
  description:
    "Terminate a running terminal session. Returns its final summary and whether it was already finished.",

  strict: true,

  parameters: {
    type: "object",
    properties: {
      terminalId: {
        type: "string",
        description:
          "The terminal session ID returned by run_in_terminal in async mode.",
      },
      force: {
        type: ["boolean", "null"],
        description: "If true, force-kill the process tree. Defaults to false.",
      },
    },
    required: ["terminalId", "force"],
    additionalProperties: false,
  },

  async execute({ terminalId, force }) {
    try {
      const result = await killSession(terminalId, force ?? false);

      return {
        success: true,
        data: result,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
};
