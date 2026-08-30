import { execFile, spawn, type ChildProcess } from "child_process";
import { randomUUID } from "crypto";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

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

type OutputChunk = { stream: "stdout" | "stderr"; text: string };

type Session = {
  id: string;
  command: string;
  cwd: string | null;
  child: ChildProcess;
  status: TerminalStatus;
  exitCode: number | null;
  signal: NodeJS.Signals | null;
  startedAt: Date;
  finishedAt: Date | null;
  chunks: OutputChunk[];
  bufferedChars: number;
  readChunkIndex: number;
  readCharOffset: number;
  droppedChars: number;
};

// Hard cap on buffered output per session. A chatty, never-polled process
// (e.g. a build loop nobody checked on) will start losing its oldest,
// not-yet-read output past this point rather than growing forever.
const MAX_BUFFER_CHARS = 500_000;

// Finished sessions stick around so their output can still be read after
// the fact, but not forever — they're swept out after this long.
const SESSION_TTL_MS = 30 * 60 * 1000;

const sessions = new Map<string, Session>();

function sweepExpiredSessions(): void {
  const now = Date.now();
  for (const [id, session] of sessions) {
    if (session.status !== "running" && session.finishedAt) {
      if (now - session.finishedAt.getTime() > SESSION_TTL_MS) {
        sessions.delete(id);
      }
    }
  }
}

function appendOutput(
  session: Session,
  stream: "stdout" | "stderr",
  text: string,
): void {
  if (text.length === 0) return;

  session.chunks.push({ stream, text });
  session.bufferedChars += text.length;

  while (
    session.bufferedChars > MAX_BUFFER_CHARS &&
    session.chunks.length > 0
  ) {
    const removed = session.chunks[0];
    if (!removed) break;

    if (session.readChunkIndex > 0) {
      session.chunks.shift();
      session.readChunkIndex -= 1;
    } else {
      const unreadPortion = removed.text.length - session.readCharOffset;
      session.droppedChars += Math.max(unreadPortion, 0);
      session.chunks.shift();
      session.readCharOffset = 0;
    }
    session.bufferedChars -= removed.text.length;
  }
}

function toSummary(session: Session): TerminalSummary {
  return {
    id: session.id,
    command: session.command,
    cwd: session.cwd,
    pid: session.child.pid ?? null,
    status: session.status,
    exitCode: session.exitCode,
    signal: session.signal,
    startedAt: session.startedAt.toISOString(),
    finishedAt: session.finishedAt ? session.finishedAt.toISOString() : null,
  };
}

function requireSession(id: string): Session {
  const session = sessions.get(id);
  if (!session) {
    throw new Error(
      `No terminal session found with id "${id}". It may have already finished and expired.`,
    );
  }
  return session;
}

export function createSession(command: string, cwd?: string): TerminalSummary {
  sweepExpiredSessions();

  const id = randomUUID();

  const child = spawn(command, {
    cwd: cwd ?? undefined,
    shell: true,
    detached: process.platform !== "win32",
    stdio: ["pipe", "pipe", "pipe"],
    windowsHide: false,
  });

  const session: Session = {
    id,
    command,
    cwd: cwd ?? null,
    child,
    status: "running",
    exitCode: null,
    signal: null,
    startedAt: new Date(),
    finishedAt: null,
    chunks: [],
    bufferedChars: 0,
    readChunkIndex: 0,
    readCharOffset: 0,
    droppedChars: 0,
  };

  child.stdout?.on("data", (data: Buffer) =>
    appendOutput(session, "stdout", data.toString("utf8")),
  );
  child.stderr?.on("data", (data: Buffer) =>
    appendOutput(session, "stderr", data.toString("utf8")),
  );

  child.on("error", (err) => {
    session.status = "error";
    session.finishedAt = new Date();
    appendOutput(session, "stderr", `\n[terminal error] ${err.message}\n`);
  });

  child.on("exit", (code, signal) => {
    // killSession() sets status to "killed" before actually killing the
    // process; don't let this handler overwrite that with "exited".
    if (session.status !== "killed" && session.status !== "error") {
      session.status = "exited";
    }
    session.exitCode = code;
    session.signal = signal;
    session.finishedAt = session.finishedAt ?? new Date();
  });

  sessions.set(id, session);

  return toSummary(session);
}

export async function runCommandSync(
  command: string,
  cwd?: string,
  timeoutMs = 60_000,
): Promise<{
  stdout: string;
  stderr: string;
  output: string;
  exitCode: number | null;
  signal: NodeJS.Signals | null;
  status: "exited" | "killed" | "error";
  timedOut: boolean;
}> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, {
      cwd: cwd ?? undefined,
      shell: true,
      stdio: ["pipe", "pipe", "pipe"],
      windowsHide: false,
    });

    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let settled = false;

    const finish = (
      nextStatus: "exited" | "killed" | "error",
      nextExitCode: number | null,
      nextSignal: NodeJS.Signals | null,
      nextOutput: string,
    ) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout,
        stderr,
        output: nextOutput,
        exitCode: nextExitCode,
        signal: nextSignal,
        status: nextStatus,
        timedOut,
      });
    };

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill(process.platform === "win32" ? "SIGTERM" : "SIGTERM");
      finish("killed", null, "SIGTERM", `${stdout}${stderr}`);
    }, timeoutMs);

    child.stdout?.on("data", (data: Buffer) => {
      stdout += data.toString("utf8");
    });

    child.stderr?.on("data", (data: Buffer) => {
      stderr += data.toString("utf8");
    });

    child.once("error", (err) => {
      finish("error", null, null, `${stdout}${stderr}\n[terminal error] ${err.message}\n`);
    });

    child.once("exit", (code, signal) => {
      const output = `${stdout}${stderr}`;
      if (timedOut) {
        finish("killed", code ?? null, signal, output);
        return;
      }
      finish("exited", code, signal, output);
    });
  });
}

export function getSummary(id: string): TerminalSummary {
  return toSummary(requireSession(id));
}

export function readOutput(
  id: string,
  maxChars: number,
): {
  summary: TerminalSummary;
  output: string;
  truncated: boolean;
  droppedChars: number;
} {
  const session = requireSession(id);

  let remaining = maxChars;
  let output = "";
  let chunkIndex = session.readChunkIndex;
  let charOffset = session.readCharOffset;

  while (chunkIndex < session.chunks.length && remaining > 0) {
    const chunk = session.chunks[chunkIndex];
    if (!chunk) break;

    const available = chunk.text.length - charOffset;
    const take = Math.min(available, remaining);
    output += chunk.text.slice(charOffset, charOffset + take);
    charOffset += take;
    remaining -= take;

    if (charOffset >= chunk.text.length) {
      chunkIndex += 1;
      charOffset = 0;
    }
  }

  session.readChunkIndex = chunkIndex;
  session.readCharOffset = charOffset;

  const truncated = chunkIndex < session.chunks.length;
  const droppedChars = session.droppedChars;
  session.droppedChars = 0;

  return { summary: toSummary(session), output, truncated, droppedChars };
}

export async function writeInput(
  id: string,
  text: string,
): Promise<TerminalSummary> {
  const session = requireSession(id);

  if (session.status !== "running") {
    throw new Error(
      `Terminal "${id}" is not running (status: ${session.status}); cannot send input.`,
    );
  }

  const stdin = session.child.stdin;
  if (!stdin || stdin.destroyed) {
    throw new Error(`Terminal "${id}" has no writable input stream.`);
  }

  await new Promise<void>((resolve, reject) => {
    stdin.write(text, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  return toSummary(session);
}

export async function killSession(
  id: string,
  force: boolean,
): Promise<TerminalSummary & { alreadyFinished: boolean }> {
  const session = requireSession(id);

  if (session.status !== "running") {
    return { ...toSummary(session), alreadyFinished: true };
  }

  const pid = session.child.pid;
  if (pid === undefined) {
    throw new Error(
      `Terminal "${id}" has no process ID; it may have failed to start.`,
    );
  }

  session.status = "killed";

  if (process.platform === "win32") {
    const args = ["/PID", String(pid), "/T"];
    if (force) args.push("/F");
    try {
      await execFileAsync("taskkill", args, { windowsHide: true });
    } catch (err) {
      const code = Number(
        (err as NodeJS.ErrnoException & { code?: number | string }).code,
      );
      if (code !== 128) throw err;
    }
  } else {
    try {
      process.kill(-pid, force ? "SIGKILL" : "SIGTERM");
    } catch {
      session.child.kill(force ? "SIGKILL" : "SIGTERM");
    }
  }

  session.finishedAt = session.finishedAt ?? new Date();

  return { ...toSummary(session), alreadyFinished: false };
}
