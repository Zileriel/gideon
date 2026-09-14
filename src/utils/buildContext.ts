import { MemoryStore } from "../db/stores/memory.js";
import { PersonalityStore } from "../db/stores/personality.js";
import type { GideonContext } from "../types/context.js";

const IDENTITY_MEMORY_SUMMARY = "User identity";

export async function buildContext(
  sessionId: string | null = null,
): Promise<GideonContext> {
  const identity = MemoryStore.find(IDENTITY_MEMORY_SUMMARY, 1)[0];

  return {
    userName:
      identity?.summary === IDENTITY_MEMORY_SUMMARY ? identity.content : null,
    memories: MemoryStore.summary(),
    personality: PersonalityStore.load(),
    sessionId,
  };
}
