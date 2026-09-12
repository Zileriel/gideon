import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "update_gmail_draft",
  description: "Update an existing Gmail draft by its draft ID.",
  deferLoading: true,

  parameters: z.object({
    draftId: z.string().describe("The Gmail draft ID to update."),
    to: z.string().describe("The recipient email address."),
    subject: z.string().describe("The email subject."),
    body: z.string().describe("The email body."),
    cc: z.string().optional().describe("Optional CC recipients."),
    bcc: z.string().optional().describe("Optional BCC recipients."),
  }),

  execute: async ({ draftId, to, subject, body, cc, bcc }) => {
    return await gmail.updateDraft({ draftId, to, subject, body, cc, bcc });
  },
});
