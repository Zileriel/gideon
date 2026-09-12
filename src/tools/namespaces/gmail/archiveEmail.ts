import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "archive_gmail_email",
  description: "Archive a Gmail message by its message ID.",
  deferLoading: true,

  parameters: z.object({
    messageId: z.string().describe("The Gmail message ID to archive."),
  }),

  execute: async ({ messageId }) => {
    return await gmail.archiveEmail(messageId);
  },
});
