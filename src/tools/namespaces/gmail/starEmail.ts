import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "star_gmail_email",
  description: "Star a Gmail message by its message ID.",
  deferLoading: true,

  parameters: z.object({
    messageId: z.string().describe("The Gmail message ID to star."),
  }),

  execute: async ({ messageId }) => {
    return await gmail.starEmail(messageId);
  },
});
