import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "restore_gmail_thread",
  description: "Restore a Gmail thread from trash by its thread ID.",
  deferLoading: true,

  parameters: z.object({
    threadId: z.string().describe("The Gmail thread ID to restore from trash."),
  }),

  execute: async ({ threadId }) => {
    return await gmail.restoreThread(threadId);
  },
});
