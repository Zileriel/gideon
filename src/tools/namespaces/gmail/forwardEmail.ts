import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "forward_gmail_email",
  description: "Forward a Gmail message by message ID to a recipient.",
  deferLoading: true,

  parameters: z.object({
    messageId: z.string().describe("The Gmail message ID to forward."),
    to: z
      .string()
      .describe("Recipient email address for the forwarded message."),
    body: z
      .string()
      .optional()
      .describe("Optional note to prepend before the forwarded body."),
  }),

  execute: async ({ messageId, to, body }) => {
    return await gmail.forwardEmail({ messageId, to, body });
  },
});
