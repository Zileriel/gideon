import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "get_gmail_thread",
  description: "Fetch one Gmail thread by its thread ID.",
  deferLoading: true,

  parameters: z.object({
    threadId: z.string().describe("The Gmail thread ID to fetch."),
  }),

  execute: async ({ threadId }) => {
    return await gmail.getThread(threadId);
  },
});
