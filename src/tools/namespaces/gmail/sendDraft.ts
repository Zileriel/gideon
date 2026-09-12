import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "send_gmail_draft",
  description: "Send an existing Gmail draft by its draft ID.",
  deferLoading: true,

  parameters: z.object({
    draftId: z.string().describe("The Gmail draft ID to send."),
  }),

  execute: async ({ draftId }) => {
    return await gmail.sendDraft(draftId);
  },
});
