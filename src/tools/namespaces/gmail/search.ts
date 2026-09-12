import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "search_gmail",
  description: "Search the user's Gmail inbox for emails matching a query.",

  parameters: z.object({
    query: z.string().describe("Gmail search query"),
  }),

  execute: async ({ query }) => {
    return await gmail.searchEmails(query);
  },
});
