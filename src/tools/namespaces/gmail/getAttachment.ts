import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "get_gmail_attachment",
  description:
    "Fetch one attachment metadata or payload by message and attachment ID.",
  deferLoading: true,

  parameters: z.object({
    messageId: z
      .string()
      .describe("The Gmail message ID containing the attachment."),
    attachmentId: z.string().describe("The Gmail attachment ID to fetch."),
  }),

  execute: async ({ messageId, attachmentId }) => {
    return await gmail.getAttachment(messageId, attachmentId);
  },
});
