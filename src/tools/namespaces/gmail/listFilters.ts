import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "list_gmail_filters",
  description: "List Gmail filters configured for the authenticated user.",
  deferLoading: true,

  parameters: z.object({}),

  execute: async () => {
    return await gmail.listFilters();
  },
});
