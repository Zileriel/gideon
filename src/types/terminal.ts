export type TerminalStatus = "running" | "exited" | "killed" | "error";

export type TerminalSummary = {
  id: string;
  command: string;
  cwd: string | null;
  pid: number | null;
  status: TerminalStatus;
  exitCode: number | null;
  signal: NodeJS.Signals | null;
  startedAt: string;
  finishedAt: string | null;
};

export type OutputChunk = { stream: "stdout" | "stderr"; text: string };

export type RunCommandOutcome =
  | { type: "exit"; exitCode: number }
  | { type: "timeout" };

export type RunCommandResult = {
  stdout: string;
  stderr: string;
  output: string;
  outcome: RunCommandOutcome;
};

export type RunCommandOptions = {
  cwd?: string | undefined;
  timeoutMs?: number | undefined;
  maxOutputBytes?: number | undefined;
  killGraceMs?: number | undefined;
};
