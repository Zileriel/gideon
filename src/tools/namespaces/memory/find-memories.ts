import { tool } from "@openai/agents";
import { z } from "zod";
import { MemoryStore } from "../../../db/stores/memory.js";

export default tool({
  name: "find_memories",
  description:
    "Search saved memories by keyword across both their summaries and full content. Use this when the memory index doesn't obviously name what you're looking for, or to double-check whether something has already been saved before creating a new memory.",
  deferLoading: true,

  parameters: z.object({
    query: z.string().describe("Keyword or phrase to search for in memories."),
    limit: z
      .number()
      .int()
      .min(1)
      .optional()
      .describe("Maximum number of matching memories to return."),
  }),

  execute: async ({ query, limit }) => {
    try {
      const memories = MemoryStore.find(query, limit ?? 10);

      return { success: true, data: memories };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
