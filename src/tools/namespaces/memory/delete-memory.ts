import { tool } from "@openai/agents";
import { z } from "zod";
import { MemoryStore } from "../../../db/stores/memory.js";

export default tool({
  name: "delete_memory",
  description:
    "Permanently delete a saved memory by its id. Use this when a memory is outdated or no longer relevant — e.g. when replacing it with an updated one via create_memory.",
  deferLoading: true,

  parameters: z.object({
    memoryId: z.string().describe("The memory ID to delete."),
  }),

  execute: async ({ memoryId }) => {
    try {
      const deleted = MemoryStore.delete(memoryId);

      return { success: deleted };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
