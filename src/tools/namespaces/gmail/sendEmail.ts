import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "send_gmail_email",
  description: "Send a plain-text email via the authenticated Gmail account.",

  parameters: z.object({
    to: z.string().describe("The recipient email address."),
    subject: z.string().describe("The email subject."),
    body: z.string().describe("The email body."),
  }),

  execute: async ({ to, subject, body }) => {
    return await gmail.sendEmail({ to, subject, body });
  },
});
