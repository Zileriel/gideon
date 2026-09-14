import ora from "ora";
import { Gideon } from "../agents/gideon.js";
import { Microphone } from "../integrations/microphone.js";
import { Console } from "../utils/console.js";
import { normalizeTextChunk } from "../utils/text.js";
import { isRateLimitError, openaiError } from "../utils/error.js";

const ECHO_GUARD_MS = 250;

type Speaker = "gideon" | "user" | null;

export class RealtimeMode {
  readonly kind = "realtime" as const;

  private session: any = null;
  private microphone: Microphone | null = null;

  private assistantSpeaking = false;
  private userWriteLock: Promise<void> = Promise.resolve();
  private currentLine: Speaker = null;

  constructor(private readonly display: Console) {}

  get isConnected(): boolean {
    return this.session !== null;
  }

  get hasActiveCall(): boolean {
    return this.microphone !== null;
  }

  async connect(): Promise<void> {
    const spinner = ora("Connecting...").start();

    try {
      this.session = await this.createSession();
      spinner.succeed("Realtime mode ready.");
    } catch (error) {
      spinner.fail("Could not connect to Realtime.");
      throw error;
    }
  }

  async startCall(): Promise<void> {
    if (!this.session) {
      this.display.error("Realtime session is not connected.");
      return;
    }

    if (this.microphone) {
      return;
    }

    const microphone = new Microphone();

    await microphone.start((audio: Buffer) => {
      if (audio.length === 0) return;
      if (this.assistantSpeaking) return;

      this.session.sendAudio(Microphone.toArrayBuffer(audio), {
        commit: false,
      });
    });

    this.microphone = microphone;
  }

  async endCall(): Promise<void> {
    if (!this.microphone) {
      this.display.warn("No active call.");
      return;
    }

    this.microphone.stop();
    this.microphone = null;
  }

  async send(prompt: string): Promise<void> {
    if (!this.session) {
      this.display.error("Realtime session is not connected.");
      return;
    }

    const turnComplete = this.waitForTurn();

    this.session.sendMessage(prompt);

    await turnComplete;
    await Gideon.waitForAudio();
  }

  close(): void {
    this.microphone?.stop();
    this.microphone = null;

    this.session?.close();
    this.session = null;
  }

  /* --------------------------------- Session -------------------------------- */

  private async createSession() {
    const session = await Gideon.connect();
    let speaking = false;

    session.on("audio", (event: any) => {
      this.assistantSpeaking = true;
      Gideon.queueAudio(Buffer.from(event.data));
    });

    session.on("error", (error: any) => {
      if (isRateLimitError(error)) return;

      this.display.error(`\n[Realtime]: ${openaiError(error)}`);
    });

    session.transport.on("audio_transcript_delta", (event: any) => {
      if (!speaking) {
        this.claimGideonLine();
        speaking = true;
      }

      this.display.stopGideonSpinner();
      this.display.write(normalizeTextChunk(event.delta));
    });

    session.transport.on("turn_done", async () => {
      speaking = false;
      this.currentLine = null;

      this.display.endGideonLine();

      await Gideon.waitForAudio();
      await new Promise((resolve) => setTimeout(resolve, ECHO_GUARD_MS));

      this.assistantSpeaking = false;
    });

    session.transport.on(
      "conversation.item.input_audio_transcription.delta",
      (event: any) => {
        this.enqueueUserWrite(async () => {
          await this.claimUserLine();
          this.display.write(normalizeTextChunk(event.delta));
        });
      },
    );

    session.transport.on(
      "conversation.item.input_audio_transcription.completed",
      (event: any) => {
        this.enqueueUserWrite(() => {
          this.currentLine = null;
          this.display.endUserLine();
        });
      },
    );

    await session.connect({
      apiKey: process.env.OPENAI_API_KEY || "",
    });

    return session;
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Private                                  */
  /* -------------------------------------------------------------------------- */

  private claimGideonLine(): void {
    if (this.currentLine !== "gideon") {
      this.display.startGideonLine();
      this.currentLine = "gideon";
    }
  }

  private async claimUserLine(): Promise<void> {
    if (this.currentLine !== "user") {
      this.display.startUserLine();
      this.currentLine = "user";
    }
  }

  private enqueueUserWrite(fn: () => Promise<void> | void): void {
    this.userWriteLock = this.userWriteLock.then(fn).catch((error) => {
      this.display.error("\nTranscript write error:", error);
    });
  }

  private waitForTurn(): Promise<void> {
    return new Promise((resolve, reject) => {
      const onDone = () => {
        cleanup();
        resolve();
      };

      const onError = (error: any) => {
        cleanup();
        reject(error);
      };

      const cleanup = () => {
        this.session.transport.off("turn_done", onDone);
        this.session.off("error", onError);
      };

      this.session.transport.once("turn_done", onDone);
      this.session.once("error", onError);
    });
  }
}
