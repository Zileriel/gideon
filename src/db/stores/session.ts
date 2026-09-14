import { OpenAIResponsesCompactionSession } from "@openai/agents";
import {
  OPENAI_DEFAULT_MODEL,
  SESSION_TITLE_MAX_LENGTH,
} from "../../config.js";
import { Sessions as SessionsRepository } from "../repositories/sessions.js";
import { SqliteSession } from "../../sessions/sqliteSession.js";
import type {
  ListSessionsOptions,
  SessionOptions,
  SessionSummary,
} from "../../types/session.js";

/* -------------------------------------------------------------------------- */
/*                                  Sessions                                  */
/* -------------------------------------------------------------------------- */

export type CreateSessionOptions = SessionOptions & {
  /**
   * Wrap the store in `OpenAIResponsesCompactionSession` so long conversations
   * are summarised server-side instead of growing without bound.
   */
  compaction?: boolean;
};

/**
 * Entry point for conversation persistence: creates and resumes SQLite-backed
 * sessions and lists what is already stored.
 */
export class SessionStore {
  /* -------------------------------------------------------------------------- */
  /*                                   Methods                                  */
  /* -------------------------------------------------------------------------- */

  static create(options: CreateSessionOptions = {}) {
    const { compaction, ...sessionOptions } = options;
    const session = new SqliteSession(sessionOptions);

    if (!compaction) {
      return session;
    }

    return new OpenAIResponsesCompactionSession({
      underlyingSession: session,
      model: OPENAI_DEFAULT_MODEL,
    });
  }

  static resume(sessionId: string, options: CreateSessionOptions = {}) {
    if (!SessionsRepository.find(sessionId)) {
      throw new Error(`Unknown session: ${sessionId}`);
    }

    return this.create({ ...options, sessionId });
  }

  static list(options?: ListSessionsOptions): SessionSummary[] {
    return SessionsRepository.list(options);
  }

  static delete(sessionId: string): boolean {
    return SessionsRepository.delete(sessionId);
  }

  static rename(sessionId: string, title: string | null): void {
    SessionsRepository.rename(sessionId, title);
  }

  static autoTitle(sessionId: string, prompt: string): void {
    const record = SessionsRepository.find(sessionId);

    if (!record || record.title) {
      return;
    }

    const title = this.toTitle(prompt);

    if (title) {
      SessionsRepository.rename(sessionId, title);
    }
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Private                                  */
  /* -------------------------------------------------------------------------- */

  private static toTitle(prompt: string): string {
    const collapsed = prompt.replace(/\s+/g, " ").trim();

    if (collapsed.length <= SESSION_TITLE_MAX_LENGTH) {
      return collapsed;
    }

    return `${collapsed.slice(0, SESSION_TITLE_MAX_LENGTH - 1).trimEnd()}…`;
  }
}
