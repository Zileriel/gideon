import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "update_gmail_label",
  description: "Update an existing Gmail label by its label ID.",
  deferLoading: true,

  parameters: z
    .object({
      labelId: z.string().describe("The Gmail label ID to update."),
      patch: z
        .object({
          name: z.string().optional().describe("New label name."),
          messageListVisibility: z
            .string()
            .optional()
            .describe("Visibility of the label in the message list."),
          labelListVisibility: z
            .string()
            .optional()
            .describe("Visibility of the label in the label list."),
          color: z
            .object({
              textColor: z.string().optional(),
              backgroundColor: z.string().optional(),
            })
            .optional()
            .describe("Optional label color metadata."),
        })
        .strict()
        .describe("Partial label fields to update."),
    })
    .strict(),

  execute: async ({ labelId, patch }) => {
    return await gmail.updateLabel(labelId, patch);
  },
});
