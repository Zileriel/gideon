import { tool } from "@openai/agents";
import z from "zod";
import { Coder } from "../../../agents/coder.js";
import { SubAgentJobs } from "../../../sub-agents/subAgentJobs.js";

export default tool({
  name: "start_coder_agent",
  description:
    "Kick off the Coder sub-agent in the background and return immediately with a runId — coding tasks can take a while, so don't wait on this synchronously. Keep the conversation going; you'll be notified automatically when it finishes, or you can poll with check_subagent_job.",

  parameters: z.object({
    prompt: z
      .string()
      .describe("The coding task to delegate, with full context."),
  }),

  execute: async ({ prompt }) => {
    const job = SubAgentJobs.start(Coder, prompt, "Coder");
    return { success: true, data: { runId: job.runId, status: job.status } };
  },
});
