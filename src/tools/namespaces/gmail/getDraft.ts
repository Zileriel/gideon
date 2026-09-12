import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "get_gmail_draft",
  description: "Fetch one Gmail draft by its draft ID.",
  deferLoading: true,

  parameters: z.object({
    draftId: z.string().describe("The Gmail draft ID to fetch."),
  }),

  execute: async ({ draftId }) => {
    return await gmail.getDraft(draftId);
  },
});
