import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "delete_gmail_filter",
  description: "Delete a Gmail filter by its filter ID.",
  deferLoading: true,

  parameters: z.object({
    filterId: z.string().describe("The Gmail filter ID to delete."),
  }),

  execute: async ({ filterId }) => {
    return await gmail.deleteFilter(filterId);
  },
});
