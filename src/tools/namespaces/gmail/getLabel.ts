import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "get_gmail_label",
  description: "Fetch a single Gmail label by its label ID.",
  deferLoading: true,

  parameters: z.object({
    labelId: z.string().describe("The Gmail label ID to fetch."),
  }),

  execute: async ({ labelId }) => {
    return await gmail.getLabel(labelId);
  },
});
