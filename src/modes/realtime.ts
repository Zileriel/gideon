import ora from "ora";
import { Gideon } from "../agents/gideon.js";
import { Typewriter } from "../integrations/typewritter.js";
import { Microphone } from "../integrations/microphone.js";
import { Console } from "../utils/console.js";
import { normalizeTextChunk } from "../utils/text.js";

/**
 * Realtime voice mode. Owns the realtime session and microphone lifecycle.
 * Call `connect()` once, optionally `startCall()`/`endCall()` any number of
 * times, `send()` per text turn, and `close()` when leaving this mode.
 */
export class RealtimeMode {
  readonly kind = "realtime" as const;

  private session: any = null;
  private microphone: Microphone | null = null;

  private turnHasOutput = false;

  constructor(
    private readonly typewriter: Typewriter,
    private readonly display: Console,
  ) {}

  get isConnected(): boolean {
    return this.session !== null;
  }

  get hasActiveCall(): boolean {
    return this.microphone !== null;
  }

  async connect(): Promise<void> {
    const spinner = ora("Connecting to Realtime...").start();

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
    await this.typewriter.flush();
  }

  close(): void {
    this.microphone?.stop();
    this.microphone = null;

    this.session?.close();
    this.session = null;
  }

  private async createSession() {
    const session = await Gideon.connect();
    let speaking = false;

    session.on("audio", (event: any) => {
      Gideon.queueAudio(Buffer.from(event.data));
    });

    session.on("error", (error: any) => {
      this.display.error("\nRealtime error:", error);
    });

    session.transport.on("audio_transcript_delta", (event: any) => {
      if (!speaking) {
        this.display.startGideonLine();
        speaking = true;
      }

      this.typewriter.write(normalizeTextChunk(event.delta));
    });

    session.transport.on("turn_done", () => {
      speaking = false;
      this.display.endGideonLine();
    });

    await session.connect({
      apiKey: process.env.OPENAI_API_KEY || "",
    });

    return session;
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
