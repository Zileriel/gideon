import { tool } from "@openai/agents";
import { z } from "zod";
import { MemoryStore } from "../../../db/stores/memory.js";

export default tool({
  name: "create_memory",
  description:
    "Save a new memory so it persists across sessions and restarts. Provide a short, specific one-line summary (this is what shows up in the memory index Gideon sees automatically on every turn) and the full content to store separately.",
  deferLoading: true,

  parameters: z.object({
    summary: z
      .string()
      .describe(
        "A short, specific one-line summary of the memory, used in the memory index.",
      ),
    content: z.string().describe("The full memory content/details to store."),
  }),

  execute: async ({ summary, content }) => {
    try {
      const memory = MemoryStore.create({ summary, content });

      return { success: true, data: memory };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
