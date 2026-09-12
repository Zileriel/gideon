import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "delete_gmail_email",
  description: "Permanently delete a Gmail message by its message ID.",
  deferLoading: true,

  parameters: z.object({
    messageId: z
      .string()
      .describe("The Gmail message ID to permanently delete."),
  }),

  execute: async ({ messageId }) => {
    return await gmail.deleteEmail(messageId);
  },
});
