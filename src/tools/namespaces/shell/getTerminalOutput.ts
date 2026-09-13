import { tool } from "@openai/agents";
import { z } from "zod";
import { TerminalManager } from "../../../integrations/shell.js";

export default tool({
  name: "get_terminal_output",
  description:
    "Read output from a running or completed terminal session. Returns the latest buffered text and whether the output was truncated.",

  parameters: z.object({
    terminalId: z
      .string()
      .describe("The ID of the terminal session to read output from."),
    maxChars: z
      .int()
      .optional()
      .describe(
        "The maximum number of characters to return. If omitted, uses the default output limit.",
      ),
  }),

  execute({ terminalId, maxChars }) {
    try {
      const result = TerminalManager.readOutput(terminalId, maxChars ?? 20_000);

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
});
