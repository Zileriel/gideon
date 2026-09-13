import { tool } from "@openai/agents";
import { z } from "zod";
import { TerminalManager } from "../../../integrations/shell.js";

export default tool({
  name: "kill_terminal",
  description:
    "Terminate a running terminal session. Returns its final summary and whether it was already finished.",

  parameters: z.object({
    terminalId: z
      .string()
      .describe("The ID of the terminal session to terminate."),
    force: z
      .boolean()
      .optional()
      .describe(
        "Whether to forcefully terminate the session. If omitted, uses the default termination behavior.",
      ),
  }),

  async execute({ terminalId, force }) {
    try {
      const result = await TerminalManager.killSession(
        terminalId,
        force ?? false,
      );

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
