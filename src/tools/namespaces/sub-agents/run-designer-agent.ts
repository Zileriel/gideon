import { tool } from "@openai/agents";
import z from "zod";
import { Designer } from "../../../agents/designer.js";
import { runSubAgent } from "../../../sub-agents/subAgentRunner.js";

export default tool({
  name: "run_designer_agent",
  description:
    "Delegate a visual/design task to the Designer sub-agent operating Open Pencil: layouts, components, styling, exporting assets. Give it real context — its returned report is a claim to verify, not a finished fact.",

  parameters: z.object({
    prompt: z
      .string()
      .describe("The design task to delegate, with full context."),
  }),

  execute: async ({ prompt }) => {
    return await runSubAgent(Designer, prompt, "Designer");
  },
});
