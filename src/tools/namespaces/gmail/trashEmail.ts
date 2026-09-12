import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "trash_gmail_email",
  description: "Move a Gmail message to trash by its message ID.",
  deferLoading: true,

  parameters: z.object({
    messageId: z.string().describe("The Gmail message ID to trash."),
  }),

  execute: async ({ messageId }) => {
    return await gmail.trashEmail(messageId);
  },
});
