import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "get_gmail_filter",
  description: "Fetch one Gmail filter by ID.",
  deferLoading: true,

  parameters: z.object({
    filterId: z.string().describe("The Gmail filter ID to fetch."),
  }),

  execute: async ({ filterId }) => {
    return await gmail.getFilter(filterId);
  },
});
