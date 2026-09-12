import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "list_gmail_attachments",
  description: "List attachments present on a Gmail message by its message ID.",
  deferLoading: true,

  parameters: z.object({
    messageId: z
      .string()
      .describe("The Gmail message ID whose attachments should be listed."),
  }),

  execute: async ({ messageId }) => {
    return await gmail.listAttachments(messageId);
  },
});
