import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "list_gmail_drafts",
  description: "List drafts visible to the authenticated Gmail account.",
  deferLoading: true,

  parameters: z.object({
    maxResults: z
      .number()
      .int()
      .min(1)
      .optional()
      .describe("Maximum number of drafts to return."),
  }),

  execute: async ({ maxResults }) => {
    return await gmail.listDrafts(maxResults ?? 10);
  },
});
