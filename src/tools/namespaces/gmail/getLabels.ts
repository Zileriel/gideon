import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "get_gmail_labels",
  description: "Fetch the Gmail labels visible to the authenticated user.",
  deferLoading: true,

  parameters: z.object({}),

  execute: async () => {
    return await gmail.getLabels();
  },
});
