import type { CustomTool } from "../../types/tool.js";
import { readOutput } from "../../core/terminal.js";

type Arguments = {
  terminalId: string;
  maxChars?: number | null;
};

export const getTerminalOutput: CustomTool<Arguments> = {
  type: "function",
  name: "get_terminal_output",
  description:
    "Read output from a running or completed terminal session. Returns the latest buffered text and whether the output was truncated.",

  strict: true,

  parameters: {
    type: "object",
    properties: {
      terminalId: {
        type: "string",
        description:
          "The terminal session ID returned by run_in_terminal in async mode.",
      },
      maxChars: {
        type: ["integer", "null"],
        description:
          "Maximum number of characters to read. Defaults to 20000. Higher values are truncated by the session buffer.",
      },
    },
    required: ["terminalId", "maxChars"],
    additionalProperties: false,
  },

  execute({ terminalId, maxChars }) {
    try {
      const result = readOutput(terminalId, maxChars ?? 20_000);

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
