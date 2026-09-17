import { tool } from "@openai/agents";
import z from "zod";
import { Designer } from "../../../agents/designer.js";
import { SubAgentJobs } from "../../../sub-agents/subAgentJobs.js";

export default tool({
  name: "start_designer_agent",
  description:
    "Kick off the Designer sub-agent in the background and return immediately with a runId — design tasks can take a while, so don't wait on this synchronously. Keep the conversation going; you'll be notified automatically when it finishes, or you can poll with check_subagent_job.",

  parameters: z.object({
    prompt: z
      .string()
      .describe("The figma design task to delegate, with full context."),
  }),

  execute: async ({ prompt }) => {
    const job = SubAgentJobs.start(Designer, prompt, "Designer");
    return { success: true, data: { runId: job.runId, status: job.status } };
  },
});
