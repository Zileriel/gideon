import { tool } from "@openai/agents";
import z from "zod";
import { SubAgentJobs } from "../../../sub-agents/subAgentJobs.js";

export default tool({
  name: "check_subagent_job",
  description:
    "Check the status of a background sub-agent job started with start_coder_agent or start_designer_agent: 'running', 'completed' (with output), or 'error'.",

  parameters: z.object({
    runId: z.string().describe("The runId returned when the job was started."),
  }),

  execute: async ({ runId }) => {
    const job = SubAgentJobs.get(runId);
    if (!job)
      return { success: false, error: `No job found with runId "${runId}".` };
    return { success: true, data: job };
  },
});
