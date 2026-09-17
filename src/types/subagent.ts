export type SubAgentEvent =
  | { type: "started"; agent: string; runId: string; prompt: string }
  | { type: "reasoning"; agent: string; runId: string; delta: string }
  | { type: "tool_call"; agent: string; runId: string; toolName: string }
  | { type: "text"; agent: string; runId: string; delta: string }
  | { type: "completed"; agent: string; runId: string; output: string }
  | { type: "error"; agent: string; runId: string; error: string };

export type SubAgentEventListener = (event: SubAgentEvent) => void;
