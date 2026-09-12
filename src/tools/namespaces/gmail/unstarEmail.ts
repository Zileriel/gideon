import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "unstar_gmail_email",
  description: "Remove the star flag from a Gmail message by its message ID.",
  deferLoading: true,

  parameters: z.object({
    messageId: z.string().describe("The Gmail message ID to unstar."),
  }),

  execute: async ({ messageId }) => {
    return await gmail.unstarEmail(messageId);
  },
});
