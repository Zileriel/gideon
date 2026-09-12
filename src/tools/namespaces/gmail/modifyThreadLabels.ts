import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "modify_gmail_thread_labels",
  description: "Add or remove Gmail labels from a thread by its thread ID.",
  deferLoading: true,

  parameters: z.object({
    threadId: z.string().describe("The Gmail thread ID to modify."),
    addLabelIds: z.array(z.string()).optional().describe("Label IDs to add."),
    removeLabelIds: z
      .array(z.string())
      .optional()
      .describe("Label IDs to remove."),
  }),

  execute: async ({ threadId, addLabelIds, removeLabelIds }) => {
    return await gmail.modifyThreadLabels(
      threadId,
      addLabelIds ?? [],
      removeLabelIds ?? [],
    );
  },
});
