import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "delete_gmail_draft",
  description: "Delete a Gmail draft by its draft ID.",
  deferLoading: true,

  parameters: z.object({
    draftId: z.string().describe("The Gmail draft ID to delete."),
  }),

  execute: async ({ draftId }) => {
    return await gmail.deleteDraft(draftId);
  },
});
