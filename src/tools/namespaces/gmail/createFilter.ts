import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "create_gmail_filter",
  description: "Create a Gmail filter for the authenticated account.",
  deferLoading: true,

  parameters: z
    .object({
      criteria: z
        .object({
          from: z.string().optional(),
          to: z.string().optional(),
          subject: z.string().optional(),
          query: z.string().optional(),
          hasAttachment: z.boolean().optional(),
          size: z.number().int().optional(),
          sizeComparison: z.string().optional(),
          excludeChats: z.boolean().optional(),
        })
        .strict()
        .describe("The Gmail filter criteria object."),
      action: z
        .object({
          addLabelIds: z.array(z.string()).optional(),
          removeLabelIds: z.array(z.string()).optional(),
          forwardTo: z.string().optional(),
          sendTo: z.string().optional(),
          keep: z.boolean().optional(),
          markAsRead: z.boolean().optional(),
        })
        .strict()
        .describe("The Gmail filter action object."),
    })
    .strict(),

  execute: async ({ criteria, action }) => {
    return await gmail.createFilter({ criteria, action });
  },
});
