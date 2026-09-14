import { tool } from "@openai/agents";
import { z } from "zod";
import { MemoryStore } from "../../../db/stores/memory.js";

export default tool({
  name: "get_memory",
  description:
    "Fetch the full content of one saved memory by its id, as listed in the memory index.",
  deferLoading: true,

  parameters: z.object({
    memoryId: z.string().describe("The memory ID to fetch."),
  }),

  execute: async ({ memoryId }) => {
    try {
      const memory = MemoryStore.get(memoryId);

      if (!memory) {
        return {
          success: false,
          error: `No memory found with id "${memoryId}".`,
        };
      }

      return { success: true, data: memory };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
