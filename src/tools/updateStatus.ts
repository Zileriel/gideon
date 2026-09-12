import { tool } from "@openai/agents";
import { z } from "zod";
import { Activity } from "../utils/activity.js";

export const updateStatus = tool({
  name: "update_status",

  description:
    "Display concise, task-specific progress updates to keep the user informed about what you're currently doing. Use when starting or switching significant steps, especially for operations that may take time.",

  parameters: z.object({
    message: z.string(),
  }),

  execute: async ({ message }) => {
    Activity.update(message);

    return "Status update displayed.";
  },
});
