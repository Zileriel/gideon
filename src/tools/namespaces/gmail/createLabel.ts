import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "create_gmail_label",
  description: "Create a Gmail label in the authenticated user's account.",
  deferLoading: true,

  parameters: z.object({
    name: z.string().describe("The label name."),
    color: z
      .object({
        textColor: z.string().optional(),
        backgroundColor: z.string().optional(),
      })
      .optional()
      .describe("Optional color metadata for the label."),
    messageListVisibility: z
      .string()
      .optional()
      .describe("Optional message list visibility."),
    labelListVisibility: z
      .string()
      .optional()
      .describe("Optional label list visibility."),
  }),

  execute: async ({
    name,
    color,
    messageListVisibility,
    labelListVisibility,
  }) => {
    return await gmail.createLabel({
      name,
      color,
      messageListVisibility,
      labelListVisibility,
    });
  },
});
