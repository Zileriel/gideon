import { randomUUID } from "node:crypto";
import {
  applySessionHistoryMutations,
  UserError,
  type AgentInputItem,
  type SessionHistoryRewriteArgs,
  type SessionHistoryRewriteAwareSession,
  type SessionHistoryTransactionArgs,
  type SessionHistoryTransactionAwareSession,
} from "@openai/agents";
import { Sessions } from "../db/repositories/sessions.js";
import type { SessionOptions, SessionRecord } from "../types/session.js";

/* -------------------------------------------------------------------------- */
/*                               Sqlite Session                               */
/* -------------------------------------------------------------------------- */

/**
 * Durable {@link https://openai.github.io/openai-agents-js | Session} backed by
 * SQLite, so conversations survive restarts.
 *
 * Drop-in replacement for `MemorySession`: pass it to `run()` as `session` and
 * the runner persists every turn automatically.
 */
export class SqliteSession
  implements
    SessionHistoryRewriteAwareSession,
    SessionHistoryTransactionAwareSession
{
  readonly id: string;

  constructor(options: SessionOptions = {}) {
    this.id = options.sessionId ?? randomUUID();

    const existed = Sessions.find(this.id) !== undefined;

    Sessions.ensure(this.id, options.title ?? null);

    if (!existed && options.initialItems?.length) {
      Sessions.addItems(this.id, options.initialItems);
    }
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Getters                                  */
  /* -------------------------------------------------------------------------- */

  get record(): SessionRecord | undefined {
    return Sessions.find(this.id);
  }

  get title(): string | null {
    return this.record?.title ?? null;
  }

  /* -------------------------------------------------------------------------- */
  /*                              Session Interface                             */
  /* -------------------------------------------------------------------------- */

  async getSessionId(): Promise<string> {
    return this.id;
  }

  async getItems(limit?: number): Promise<AgentInputItem[]> {
    return Sessions.getItems(this.id, limit);
  }

  async addItems(items: AgentInputItem[]): Promise<void> {
    Sessions.addItems(this.id, items);
  }

  async popItem(): Promise<AgentInputItem | undefined> {
    return Sessions.popItem(this.id);
  }

  async clearSession(): Promise<void> {
    Sessions.clearItems(this.id);
  }

  async replaceHistoryWithCompaction(items: AgentInputItem[]): Promise<void> {
    Sessions.replaceItems(this.id, items);
  }

  async applyHistoryMutations(args: SessionHistoryRewriteArgs): Promise<void> {
    if (args.mutations.length === 0) {
      return;
    }

    const items = Sessions.getItems(this.id);

    Sessions.replaceItems(
      this.id,
      applySessionHistoryMutations(items, args.mutations),
    );
  }

  async applyHistoryTransaction(
    args: SessionHistoryTransactionArgs,
  ): Promise<void> {
    const operationId = args?.operationId;

    if (typeof operationId !== "string" || !operationId.trim()) {
      throw new UserError(
        "Session history transaction operationId must be a non-empty string.",
      );
    }

    const transaction = args.transaction;

    if (!transaction || typeof transaction !== "object") {
      throw new UserError("Session history transaction must be an object.");
    }

    const fingerprint = Sessions.canonicalize(transaction);
    const recorded = Sessions.findTransaction(this.id, operationId);

    if (recorded !== undefined) {
      if (recorded !== fingerprint) {
        throw new UserError(
          "Session history operation was already applied with a different transaction.",
        );
      }

      return;
    }

    if (
      transaction.type !== "append_items" &&
      transaction.type !== "replace_suffix"
    ) {
      throw new UserError("Unsupported session history transaction type.");
    }

    Sessions.transaction(() => {
      if (transaction.type === "append_items") {
        Sessions.addItems(this.id, transaction.items);
      } else {
        const applied = Sessions.replaceSuffix(
          this.id,
          transaction.expectedSuffix,
          transaction.replacement,
        );

        if (!applied) {
          throw new UserError(
            "Session history suffix no longer matches the transaction precondition.",
          );
        }
      }

      Sessions.recordTransaction(this.id, operationId, fingerprint);
    });
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Methods                                  */
  /* -------------------------------------------------------------------------- */

  rename(title: string | null): void {
    Sessions.rename(this.id, title);
  }

  delete(): boolean {
    return Sessions.delete(this.id);
  }

  count(): number {
    return Sessions.countItems(this.id);
  }
}
