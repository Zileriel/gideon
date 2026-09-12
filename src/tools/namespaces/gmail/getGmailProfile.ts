import { tool } from "@openai/agents";
import { z } from "zod";
import { gmail } from "../../../integrations/gmail.js";

export default tool({
  name: "get_gmail_profile",
  description: "Fetch the authenticated Gmail user's profile.",
  deferLoading: true,

  parameters: z.object({}),

  execute: async () => {
    return await gmail.getGmailProfile();
  },
});
