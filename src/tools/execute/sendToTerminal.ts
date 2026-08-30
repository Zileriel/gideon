import type { CustomTool } from "../../types/tool.js";
import { writeInput } from "../../core/terminal.js";

type Arguments = {
  terminalId: string;
  input: string;
};

export const sendToTerminal: CustomTool<Arguments> = {
  type: "function",
  name: "send_to_terminal",
  description:
    "Send text input to a running terminal session, for example interactive stdin or shell commands.",

  strict: true,

  parameters: {
    type: "object",
    properties: {
      terminalId: {
        type: "string",
        description: "The terminal session ID returned by run_in_terminal in async mode.",
      },
      input: {
        type: "string",
        description: "Text to write to the process standard input stream.",
      },
    },
    required: ["terminalId", "input"],
    additionalProperties: false,
  },

  async execute({ terminalId, input }) {
    try {
      const summary = await writeInput(terminalId, input);

      return {
        success: true,
        data: summary,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
};
