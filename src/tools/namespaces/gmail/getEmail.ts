import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "get_gmail_email",
  description: "Fetch a single Gmail message by its message ID.",

  parameters: z.object({
    messageId: z.string().describe("The Gmail message ID to fetch."),
  }),

  execute: async ({ messageId }) => {
    return await gmail.getEmail(messageId);
  },
});
