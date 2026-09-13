import { tool } from "@openai/agents";
import { z } from "zod";
import { TerminalManager } from "../../../integrations/shell.js";

export default tool({
  name: "send_to_terminal",
  description:
    "Send text input to a running terminal session, for example interactive stdin or shell commands.",

  parameters: z.object({
    terminalId: z
      .string()
      .describe("The ID of the terminal session to send input to."),
    input: z
      .string()
      .describe("The text to send to the terminal session as input."),
  }),

  async execute({ terminalId, input }) {
    try {
      const summary = await TerminalManager.writeInput(terminalId, input);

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
});
