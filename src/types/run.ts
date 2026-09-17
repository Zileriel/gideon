import type { RunToolApprovalItem } from "@openai/agents";

export type GideonRunEvent =
  | { type: "started" }
  | { type: "reasoning"; delta: string }
  | { type: "text"; delta: string }
  | { type: "tool_call"; toolName: string }
  | { type: "interruption"; interruption: RunToolApprovalItem }
  | { type: "completed"; output: string }
  | { type: "cancelled" }
  | { type: "error"; error: string };

export type GideonRunEventListener = (event: GideonRunEvent) => void;

export type GideonRunEventMap = {
  [K in GideonRunEvent["type"]]: Extract<GideonRunEvent, { type: K }>;
};

export type GideonRunHandle = {
  on<K extends keyof GideonRunEventMap>(
    eventType: K,
    listener: (event: GideonRunEventMap[K]) => void,
  ): () => void;
  onEvent(listener: GideonRunEventListener): () => void;
  approve(interruption: RunToolApprovalItem): void;
  reject(interruption: RunToolApprovalItem): void;
  cancel(): void;
  readonly stream: any;
  readonly completed: Promise<void>;
  readonly textStream: NodeJS.ReadableStream;
  readonly interruptions: RunToolApprovalItem[];
};
