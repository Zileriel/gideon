import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "delete_gmail_label",
  description: "Delete a Gmail label by its label ID.",
  deferLoading: true,

  parameters: z.object({
    labelId: z.string().describe("The Gmail label ID to delete."),
  }),

  execute: async ({ labelId }) => {
    return await gmail.deleteLabel(labelId);
  },
});
