import { Memories } from "../repositories/memories.js";
import type {
  CreateMemoryOptions,
  ListMemoriesOptions,
  MemoryRecord,
} from "../../types/memory.js";

/* -------------------------------------------------------------------------- */
/*                                   Memory                                   */
/* -------------------------------------------------------------------------- */

const DEFAULT_SEARCH_LIMIT = 10;
const DEFAULT_SUMMARY_LIMIT = 50;

/**
 * Entry point for Gideon's persistent memory store: durable, cross-session
 * facts that survive restarts, separate from any single conversation's
 * session history.
 *
 * Memories are deliberately *not* attached to every request in full — only a
 * compact index of their summaries is injected into Gideon's instructions
 * (see {@link MemoryStore.summary}), so Gideon can decide for itself, based
 * on the current prompt, whether a memory is worth loading in full via the
 * `get_memory` / `find_memories` tools.
 */
export class MemoryStore {
  /* -------------------------------------------------------------------------- */
  /*                                   Methods                                  */
  /* -------------------------------------------------------------------------- */

  static create(options: CreateMemoryOptions): MemoryRecord {
    return Memories.create(options);
  }

  static update(
    id: string,
    patch: { summary?: string; content?: string },
  ): MemoryRecord | undefined {
    Memories.update(id, patch);
    return Memories.find(id);
  }

  static get(id: string): MemoryRecord | undefined {
    return Memories.find(id);
  }

  static find(query: string, limit = DEFAULT_SEARCH_LIMIT): MemoryRecord[] {
    return Memories.search(query, limit);
  }

  static delete(id: string): boolean {
    return Memories.delete(id);
  }

  static list(options?: ListMemoriesOptions): MemoryRecord[] {
    return Memories.list(options);
  }

  /**
   * Builds the compact "Memory Index" block injected into Gideon's
   * instructions on every run: short summaries only, never full content, so
   * that memories cost near-nothing in context until Gideon actually decides
   * one is relevant and loads it.
   */
  static summary(limit = DEFAULT_SUMMARY_LIMIT): string {
    const total = Memories.count();

    if (total === 0) {
      return [
        "## Memory Index",
        "No memories saved yet. Use `create_memory` to save durable facts, preferences, or ongoing context worth remembering across future conversations.",
      ].join("\n");
    }

    const recent = Memories.list({ limit });

    const lines = recent.map((memory) => `- [${memory.id}] ${memory.summary}`);

    const header = [
      "## Memory Index",
      "Short summaries of memories saved from past conversations. These are NOT the full content — call `get_memory` with the id, or `find_memories` to search by keyword, whenever the current request looks related to one of these. Don't bother loading anything that doesn't look relevant.",
      "",
    ];

    const footer =
      total > recent.length
        ? [
            "",
            `(Showing the ${recent.length} most recently updated of ${total} total memories. Use find_memories to search the rest.)`,
          ]
        : [];

    return [...header, ...lines, ...footer].join("\n");
  }
}
