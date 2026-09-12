import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "mark_gmail_email_not_important",
  description:
    "Remove the important flag from a Gmail message by its message ID.",
  deferLoading: true,

  parameters: z.object({
    messageId: z
      .string()
      .describe("The Gmail message ID to unmark as important."),
  }),

  execute: async ({ messageId }) => {
    return await gmail.markEmailNotImportant(messageId);
  },
});
