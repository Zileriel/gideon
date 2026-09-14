import type { Personality } from "../utils/personality.js";

export type GideonContext = {
  userName: string | null;
  memories: string;
  personality: Personality;
  sessionId: string | null;
};
