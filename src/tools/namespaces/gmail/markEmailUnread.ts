import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "mark_gmail_email_unread",
  description: "Mark a Gmail message as unread by its message ID.",
  deferLoading: true,

  parameters: z.object({
    messageId: z.string().describe("The Gmail message ID to mark as unread."),
  }),

  execute: async ({ messageId }) => {
    return await gmail.markEmailUnread(messageId);
  },
});
