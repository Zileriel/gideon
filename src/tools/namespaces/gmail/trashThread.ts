import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "trash_gmail_thread",
  description: "Move a Gmail thread to trash by its thread ID.",
  deferLoading: true,

  parameters: z.object({
    threadId: z.string().describe("The Gmail thread ID to move to trash."),
  }),

  execute: async ({ threadId }) => {
    return await gmail.trashThread(threadId);
  },
});
