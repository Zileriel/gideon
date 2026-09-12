import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "get_gmail_unread_emails",
  description: "Fetch the user's unread Gmail messages.",
  deferLoading: true,

  parameters: z.object({
    maxResults: z
      .number()
      .int()
      .min(1)
      .optional()
      .describe("Maximum number of unread emails to return."),
  }),

  execute: async ({ maxResults }) => {
    return await gmail.getUnreadEmails(maxResults ?? 10);
  },
});
