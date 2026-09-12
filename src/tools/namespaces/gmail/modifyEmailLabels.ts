import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "modify_gmail_email_labels",
  description: "Add or remove Gmail labels from a message by its message ID.",
  deferLoading: true,

  parameters: z.object({
    messageId: z.string().describe("The Gmail message ID to modify."),
    addLabelIds: z.array(z.string()).optional().describe("Label IDs to add."),
    removeLabelIds: z
      .array(z.string())
      .optional()
      .describe("Label IDs to remove."),
  }),

  execute: async ({ messageId, addLabelIds, removeLabelIds }) => {
    return await gmail.modifyEmailLabels(
      messageId,
      addLabelIds ?? [],
      removeLabelIds ?? [],
    );
  },
});
