import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "delete_gmail_thread",
  description: "Permanently delete a Gmail thread by its thread ID.",
  deferLoading: true,

  parameters: z.object({
    threadId: z.string().describe("The Gmail thread ID to permanently delete."),
  }),

  execute: async ({ threadId }) => {
    return await gmail.deleteThread(threadId);
  },
});
