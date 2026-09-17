import { tool } from "@openai/agents";
import z from "zod";
import { Coder } from "../../../agents/coder.js";
import { runSubAgent } from "../../../sub-agents/subAgentRunner.js";

export default tool({
  name: "run_coder_agent",
  description:
    "Delegate a coding task to the Coder sub-agent: writing/editing code, debugging, builds/tests, git operations. Give it real context (file paths, current state, concrete goal/constraints) — its returned report is a claim to verify, not a finished fact.",

  parameters: z.object({
    prompt: z
      .string()
      .describe("The coding task to delegate, with full context."),
  }),

  execute: async ({ prompt }) => {
    return await runSubAgent(Coder, prompt, "Coder");
  },
});
