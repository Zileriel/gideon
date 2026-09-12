import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "restore_gmail_email",
  description: "Restore a Gmail message from trash by its message ID.",
  deferLoading: true,

  parameters: z.object({
    messageId: z
      .string()
      .describe("The Gmail message ID to restore from trash."),
  }),

  execute: async ({ messageId }) => {
    return await gmail.restoreEmail(messageId);
  },
});
