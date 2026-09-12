import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "list_gmail_emails",
  description:
    "List Gmail messages using an optional Gmail query and result cap.",

  parameters: z.object({
    query: z.string().optional().describe("Optional Gmail search query."),
    maxResults: z
      .number()
      .int()
      .min(1)
      .optional()
      .describe("Maximum number of messages to return."),
  }),

  execute: async ({ query, maxResults }) => {
    return await gmail.listEmails(query ?? "", maxResults ?? 10);
  },
});
