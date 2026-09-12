import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "reply_to_gmail_email",
  description: "Reply to a Gmail message by message ID.",
  deferLoading: true,

  parameters: z.object({
    messageId: z.string().describe("The Gmail message ID to reply to."),
    body: z.string().describe("The reply body."),
    to: z
      .string()
      .optional()
      .describe("Optional override for the reply recipient."),
    subject: z.string().optional().describe("Optional reply subject override."),
  }),

  execute: async ({ messageId, body, to, subject }) => {
    return await gmail.replyToEmail({ messageId, body, to, subject });
  },
});
