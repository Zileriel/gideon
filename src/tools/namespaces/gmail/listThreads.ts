import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "list_gmail_threads",
  description:
    "List Gmail threads using an optional Gmail query and result cap.",
  deferLoading: true,

  parameters: z.object({
    query: z.string().optional().describe("Optional Gmail search query."),
    maxResults: z
      .number()
      .int()
      .min(1)
      .optional()
      .describe("Maximum number of threads to return."),
  }),

  execute: async ({ query, maxResults }) => {
    return await gmail.listThreads(query ?? "", maxResults ?? 10);
  },
});
