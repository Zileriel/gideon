import { tool } from "@openai/agents";
import z from "zod";
import { Gideon } from "../../agents/gideon.js";

export default tool({
  name: "run_sub_agent",
  description: "Delegate a task to a sub-agent who's exposed to more tools.",

  parameters: z.object({
    prompt: z.string().describe("The task to delegate."),
  }),

  execute: async ({ prompt }) => {
    const run = await Gideon.run(prompt);

    await run.completed;

    return run.stream.finalOutput;
  },
});
