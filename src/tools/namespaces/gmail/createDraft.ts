import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "create_gmail_draft",
  description: "Create a plain-text Gmail draft for the authenticated user.",
  deferLoading: true,

  parameters: z.object({
    to: z.string().describe("The recipient email address."),
    subject: z.string().describe("The email subject."),
    body: z.string().describe("The email body."),
  }),

  execute: async ({ to, subject, body }) => {
    return await gmail.createDraft({ to, subject, body });
  },
});
