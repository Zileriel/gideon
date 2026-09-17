import { EventEmitter } from "node:events";
import { RealtimeSession } from "@openai/agents/realtime";
import { Microphone } from "../integrations/microphone.js";
import { normalizeTextChunk } from "../utils/text.js";
import { Logger } from "../utils/logger.js";
import { isRateLimitError, openaiError } from "../utils/error.js";
import type { GideonContext } from "../types/context.js";
import type { RealtimeAgent } from "@openai/agents/realtime";
import type { SubAgentJob } from "../sub-agents/subAgentJobs.js";

const ECHO_GUARD_MS = 250;

export declare interface GideonCall {
  on(event: "assistant:delta", listener: (text: string) => void): this;
  on(event: "assistant:done", listener: () => void): this;
  on(event: "user:delta", listener: (text: string) => void): this;
  on(event: "user:done", listener: () => void): this;
  on(event: "audio", listener: (chunk: Buffer) => void): this;
  on(event: "error", listener: (error: unknown) => void): this;
  on(event: "ended", listener: () => void): this;
}

export class GideonCall extends EventEmitter {
  private session: RealtimeSession<GideonContext> | null = null;
  private microphone: Microphone | null = null;
  private assistantSpeaking = false;
  private ended = false;

  constructor(
    private readonly agent: RealtimeAgent<GideonContext>,
    private readonly context: GideonContext,
    private readonly waitForPlaybackDrain: () => Promise<void> = () =>
      new Promise((r) => setTimeout(r, ECHO_GUARD_MS)),
  ) {
    super();
  }

  get isActive(): boolean {
    return this.session !== null && !this.ended;
  }

  async connect(): Promise<void> {
    const session = new RealtimeSession(this.agent, {
      model: "gpt-realtime-2.1-mini",
      transport: "websocket",
      context: this.context,
    });

    session.on("audio", (event: any) => {
      this.assistantSpeaking = true;
      this.emit("audio", Buffer.from(event.data));
    });

    session.on("error", (error: any) => {
      if (isRateLimitError(error)) return;
      Logger.error("call", openaiError(error), error);
      this.emit("error", error);
    });

    session.on(
      "tool_approval_requested",
      (_context: any, _agent: any, request: any) => {
        Logger.info(
          "call.approval",
          `Auto-approved "${request?.tool?.name ?? "tool"}"`,
        );
        session.approve(request.approvalItem);
      },
    );

    session.transport.on("audio_transcript_delta", (event: any) => {
      this.emit("assistant:delta", normalizeTextChunk(event.delta));
    });

    session.transport.on("turn_done", async () => {
      this.emit("assistant:done");
      await this.waitForPlaybackDrain();
      this.assistantSpeaking = false;
    });

    session.transport.on(
      "conversation.item.input_audio_transcription.delta",
      (event: any) => this.emit("user:delta", normalizeTextChunk(event.delta)),
    );

    session.transport.on(
      "conversation.item.input_audio_transcription.completed",
      () => this.emit("user:done"),
    );

    await session.connect({ apiKey: process.env.OPENAI_API_KEY || "" });
    this.session = session;
  }

  async startMicrophone(): Promise<void> {
    if (this.microphone || !this.session) return;

    const microphone = new Microphone();
    await microphone.start((audio: Buffer) => {
      if (audio.length === 0 || this.assistantSpeaking) return;
      this.session!.sendAudio(Microphone.toArrayBuffer(audio), {
        commit: false,
      });
    });

    this.microphone = microphone;
  }

  stopMicrophone(): void {
    this.microphone?.stop();
    this.microphone = null;
  }

  async send(text: string): Promise<void> {
    if (!this.session) throw new Error("Call is not connected.");

    const turnComplete = this.waitForTurn();
    this.session.sendMessage(text);
    await turnComplete;
  }

  addImage(image: string): void {
    (this.session as any)?.addImage?.(image);
  }

  async announceBackgroundJob(job: SubAgentJob): Promise<void> {
    if (!this.session || this.ended) return;

    const summary =
      job.status === "completed"
        ? `${job.agent} just finished the background task you delegated (job ${job.runId}). Result: ${job.output}`
        : `${job.agent}'s background task (job ${job.runId}) failed: ${job.error}`;

    this.session.sendMessage(
      `[Background task update — not from the user] ${summary}`,
    );
  }

  async end(): Promise<void> {
    if (this.ended) return;
    this.ended = true;
    this.stopMicrophone();
    this.session?.close();
    this.session = null;
    this.emit("ended");
  }

  private waitForTurn(): Promise<void> {
    return new Promise((resolve, reject) => {
      const session = this.session!;
      const cleanup = () => {
        session.transport.off("turn_done", onDone);
        session.off("error", onError);
      };
      const onDone = () => {
        cleanup();
        resolve();
      };
      const onError = (error: any) => {
        cleanup();
        reject(error);
      };
      session.transport.once("turn_done", onDone);
      session.once("error", onError);
    });
  }
}
