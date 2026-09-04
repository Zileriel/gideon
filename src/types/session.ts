import type { AgentInputItem } from "@openai/agents";

export type SessionRecord = {
  id: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SessionSummary = SessionRecord & {
  itemCount: number;
};

export type SessionOptions = {
  sessionId?: string;
  title?: string;
  initialItems?: AgentInputItem[];
};

export type ListSessionsOptions = {
  limit?: number;
  offset?: number;
};
