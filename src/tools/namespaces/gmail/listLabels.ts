import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "list_gmail_labels",
  description: "List Gmail labels visible to the authenticated account.",
  deferLoading: true,

  parameters: z.object({}),

  execute: async () => {
    return await gmail.listLabels();
  },
});
