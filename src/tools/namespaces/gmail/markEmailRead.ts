import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "mark_gmail_email_read",
  description: "Mark a Gmail message as read by its message ID.",
  deferLoading: true,

  parameters: z.object({
    messageId: z.string().describe("The Gmail message ID to mark as read."),
  }),

  execute: async ({ messageId }) => {
    return await gmail.markEmailRead(messageId);
  },
});
