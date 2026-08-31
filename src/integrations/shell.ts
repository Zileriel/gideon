import { execFile, spawn, type ChildProcess } from "child_process";
import { randomUUID } from "crypto";
import { promisify } from "util";
import type {
  OutputChunk,
  RunCommandOptions,
  RunCommandOutcome,
  RunCommandResult,
  TerminalStatus,
  TerminalSummary,
} from "../types/terminal.js";

const execFileAsync = promisify(execFile);

const RUN_COMMAND_DEFAULT_TIMEOUT_MS = 60_000;
const RUN_COMMAND_DEFAULT_MAX_OUTPUT_BYTES = 10 * 1024 * 1024;
const RUN_COMMAND_DEFAULT_KILL_GRACE_MS = 5_000;

export class Terminal {
  private static readonly MAX_BUFFER_CHARS = 500_000;

  private readonly _id: string;
  private readonly _command: string;
  private readonly _cwd: string | null;
  private readonly _child: ChildProcess;
  private readonly _startedAt: Date;

  private _status: TerminalStatus = "running";
  private _exitCode: number | null = null;
  private _signal: NodeJS.Signals | null = null;
  private _finishedAt: Date | null = null;

  private chunks: OutputChunk[] = [];
  private bufferedChars = 0;
  private readChunkIndex = 0;
  private readCharOffset = 0;
  private droppedChars = 0;

  constructor(command: string, cwd?: string) {
    this._id = randomUUID();
    this._command = command;
    this._cwd = cwd ?? null;
    this._startedAt = new Date();

    this._child = spawn(command, {
      cwd: cwd ?? undefined,
      shell: true,
      detached: process.platform !== "win32",
      stdio: ["pipe", "pipe", "pipe"],
      windowsHide: false,
    });

    this.attachListeners();
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Getters                                  */
  /* -------------------------------------------------------------------------- */

  get id(): string {
    return this._id;
  }

  get command(): string {
    return this._command;
  }

  get cwd(): string | null {
    return this._cwd;
  }

  get pid(): number | null {
    return this._child.pid ?? null;
  }

  get status(): TerminalStatus {
    return this._status;
  }

  get exitCode(): number | null {
    return this._exitCode;
  }

  get signal(): NodeJS.Signals | null {
    return this._signal;
  }

  get startedAt(): Date {
    return this._startedAt;
  }

  get finishedAt(): Date | null {
    return this._finishedAt;
  }

  get isRunning(): boolean {
    return this._status === "running";
  }

  get child(): ChildProcess {
    return this._child;
  }

  get summary(): TerminalSummary {
    return {
      id: this._id,
      command: this._command,
      cwd: this._cwd,
      pid: this.pid,
      status: this._status,
      exitCode: this._exitCode,
      signal: this._signal,
      startedAt: this._startedAt.toISOString(),
      finishedAt: this._finishedAt ? this._finishedAt.toISOString() : null,
    };
  }

  /* -------------------------------------------------------------------------- */
  /*                             Setters ( Private )                            */
  /* -------------------------------------------------------------------------- */

  private setStatus(status: TerminalStatus): void {
    this._status = status;
  }

  private markFinished(
    exitCode: number | null,
    signal: NodeJS.Signals | null,
  ): void {
    this._exitCode = exitCode;
    this._signal = signal;
    this._finishedAt = this._finishedAt ?? new Date();
  }

  private attachListeners(): void {
    this._child.stdout?.on("data", (data: Buffer) =>
      this.appendOutput("stdout", data.toString("utf8")),
    );
    this._child.stderr?.on("data", (data: Buffer) =>
      this.appendOutput("stderr", data.toString("utf8")),
    );

    this._child.on("error", (err) => {
      this.setStatus("error");
      this._finishedAt = new Date();
      this.appendOutput("stderr", `\n[terminal error] ${err.message}\n`);
    });

    this._child.on("exit", (code, signal) => {
      if (this._status !== "killed" && this._status !== "error") {
        this.setStatus("exited");
      }
      this.markFinished(code, signal);
    });
  }

  private appendOutput(stream: "stdout" | "stderr", text: string): void {
    if (text.length === 0) return;

    this.chunks.push({ stream, text });
    this.bufferedChars += text.length;

    while (
      this.bufferedChars > Terminal.MAX_BUFFER_CHARS &&
      this.chunks.length > 0
    ) {
      const removed = this.chunks[0];
      if (!removed) break;

      if (this.readChunkIndex > 0) {
        this.chunks.shift();
        this.readChunkIndex -= 1;
      } else {
        const unreadPortion = removed.text.length - this.readCharOffset;
        this.droppedChars += Math.max(unreadPortion, 0);
        this.chunks.shift();
        this.readCharOffset = 0;
      }
      this.bufferedChars -= removed.text.length;
    }
  }

  /* -------------------------------------------------------------------------- */
  /*                               Public Methods                               */
  /* -------------------------------------------------------------------------- */

  read(maxChars: number): {
    output: string;
    truncated: boolean;
    droppedChars: number;
  } {
    let remaining = maxChars;
    let output = "";
    let chunkIndex = this.readChunkIndex;
    let charOffset = this.readCharOffset;

    while (chunkIndex < this.chunks.length && remaining > 0) {
      const chunk = this.chunks[chunkIndex];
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

    this.readChunkIndex = chunkIndex;
    this.readCharOffset = charOffset;

    const truncated = chunkIndex < this.chunks.length;
    const droppedChars = this.droppedChars;
    this.droppedChars = 0;

    return { output, truncated, droppedChars };
  }

  async writeInput(text: string): Promise<void> {
    if (!this.isRunning) {
      throw new Error(
        `Terminal "${this._id}" is not running (status: ${this._status}); cannot send input.`,
      );
    }

    const stdin = this._child.stdin;
    if (!stdin || stdin.destroyed) {
      throw new Error(`Terminal "${this._id}" has no writable input stream.`);
    }

    await new Promise<void>((resolve, reject) => {
      stdin.write(text, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  async kill(force: boolean): Promise<{ alreadyFinished: boolean }> {
    if (!this.isRunning) {
      return { alreadyFinished: true };
    }

    const pid = this._child.pid;
    if (pid === undefined) {
      throw new Error(
        `Terminal "${this._id}" has no process ID; it may have failed to start.`,
      );
    }

    this.setStatus("killed");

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
        this._child.kill(force ? "SIGKILL" : "SIGTERM");
      }
    }

    this._finishedAt = this._finishedAt ?? new Date();

    return { alreadyFinished: false };
  }

  static async runCommand(
    command: string,
    options: RunCommandOptions = {},
  ): Promise<RunCommandResult> {
    const {
      cwd,
      timeoutMs = RUN_COMMAND_DEFAULT_TIMEOUT_MS,
      maxOutputBytes = RUN_COMMAND_DEFAULT_MAX_OUTPUT_BYTES,
      killGraceMs = RUN_COMMAND_DEFAULT_KILL_GRACE_MS,
    } = options;

    return new Promise((resolve) => {
      const child = spawn(command, {
        cwd,
        shell: true,
        stdio: ["pipe", "pipe", "pipe"],
        windowsHide: false,
      });

      let stdout = "";
      let stderr = "";
      let output = "";
      let outputBytes = 0;
      let settled = false;
      let timedOut = false;
      let overCap = false;

      let timeoutTimer: NodeJS.Timeout | undefined;
      let killTimer: NodeJS.Timeout | undefined;

      const clearTimers = () => {
        if (timeoutTimer) clearTimeout(timeoutTimer);
        if (killTimer) clearTimeout(killTimer);
      };

      const finish = (outcome: RunCommandOutcome) => {
        if (settled) return;
        settled = true;
        clearTimers();
        resolve({ stdout, stderr, output, outcome });
      };

      const killWithEscalation = () => {
        child.kill("SIGTERM");
        killTimer = setTimeout(() => {
          if (!settled) child.kill("SIGKILL");
        }, killGraceMs);
      };

      timeoutTimer = setTimeout(() => {
        timedOut = true;
        killWithEscalation();
      }, timeoutMs);

      const appendChunk = (stream: "stdout" | "stderr", data: Buffer) => {
        if (settled || overCap) return;

        const text = data.toString("utf8");
        outputBytes += Buffer.byteLength(text, "utf8");
        if (stream === "stdout") stdout += text;
        else stderr += text;
        output += text;

        if (outputBytes > maxOutputBytes) {
          overCap = true;
          killWithEscalation();
        }
      };

      child.stdout?.on("data", (data: Buffer) => appendChunk("stdout", data));
      child.stderr?.on("data", (data: Buffer) => appendChunk("stderr", data));

      child.once("error", (err) => {
        stderr += `\n[terminal error] ${err.message}\n`;
        output += `\n[terminal error] ${err.message}\n`;
        finish({ type: "exit", exitCode: 1 });
      });

      child.once("exit", (code) => {
        if (timedOut) {
          finish({ type: "timeout" });
          return;
        }
        if (overCap) {
          stderr += `\n[terminal error] output exceeded ${maxOutputBytes} bytes; process terminated\n`;
          finish({ type: "exit", exitCode: code ?? 1 });
          return;
        }
        finish({ type: "exit", exitCode: code ?? 0 });
      });
    });
  }
}

export class TerminalManager {
  private static readonly SESSION_TTL_MS = 30 * 60 * 1000;

  private static readonly sessions = new Map<string, Terminal>();

  private constructor() {}

  static get size(): number {
    return TerminalManager.sessions.size;
  }

  private static sweepExpiredSessions(): void {
    const now = Date.now();
    for (const [id, session] of TerminalManager.sessions) {
      if (!session.isRunning && session.finishedAt) {
        if (
          now - session.finishedAt.getTime() >
          TerminalManager.SESSION_TTL_MS
        ) {
          TerminalManager.sessions.delete(id);
        }
      }
    }
  }

  private static requireSession(id: string): Terminal {
    const session = TerminalManager.sessions.get(id);
    if (!session) {
      throw new Error(
        `No terminal session found with id "${id}". It may have already finished and expired.`,
      );
    }
    return session;
  }

  static createSession(command: string, cwd?: string): TerminalSummary {
    TerminalManager.sweepExpiredSessions();

    const session = new Terminal(command, cwd);
    TerminalManager.sessions.set(session.id, session);

    return session.summary;
  }

  static getSummary(id: string): TerminalSummary {
    return TerminalManager.requireSession(id).summary;
  }

  static readOutput(
    id: string,
    maxChars: number,
  ): {
    summary: TerminalSummary;
    output: string;
    truncated: boolean;
    droppedChars: number;
  } {
    const session = TerminalManager.requireSession(id);
    const { output, truncated, droppedChars } = session.read(maxChars);
    return { summary: session.summary, output, truncated, droppedChars };
  }

  static async writeInput(id: string, text: string): Promise<TerminalSummary> {
    const session = TerminalManager.requireSession(id);
    await session.writeInput(text);
    return session.summary;
  }

  static async killSession(
    id: string,
    force: boolean,
  ): Promise<TerminalSummary & { alreadyFinished: boolean }> {
    const session = TerminalManager.requireSession(id);
    const { alreadyFinished } = await session.kill(force);
    return { ...session.summary, alreadyFinished };
  }
}
