import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "archive_gmail_thread",
  description: "Archive a Gmail thread by its thread ID.",
  deferLoading: true,

  parameters: z.object({
    threadId: z.string().describe("The Gmail thread ID to archive."),
  }),

  execute: async ({ threadId }) => {
    return await gmail.archiveThread(threadId);
  },
});
