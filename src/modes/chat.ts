import { Gideon } from "../agents/gideon.js";
import { Typewriter } from "../integrations/typewritter.js";
import { normalizeTextChunk } from "../utils/text.js";
import { Console, GIDEON_LABEL } from "../utils/console.js";
import { MemorySession } from "@openai/agents";

type ActiveRun = Awaited<ReturnType<typeof Gideon.run>>;

export class ChatMode {
  readonly kind = "chat" as const;
  private readonly session = new MemorySession();

  private activeRun: ActiveRun | null = null;

  constructor(
    private readonly typewriter: Typewriter,
    private readonly display: Console,
  ) {}

  async send(prompt: string): Promise<void> {
    const runResult = await Gideon.run(prompt, { session: this.session });
    this.activeRun = runResult;

    this.display.startGideonLine();
    this.typewriter.resetColumn(GIDEON_LABEL.length);

    try {
      for await (const chunk of runResult.textStream) {
        this.display.stopGideonSpinner();
        this.typewriter.write(normalizeTextChunk(chunk));
      }

      await runResult.completed;
      await this.typewriter.flush();
      this.display.endGideonLine();
    } catch (error: any) {
      if (!isAbortError(error)) {
        this.display.error("\nChat stream error:", error);
        this.stop();
      }
    } finally {
      this.activeRun = null;
    }
  }

  stop(): void {
    this.activeRun?.cancel?.();
    this.typewriter.cancel();
    this.activeRun = null;
  }
}

function isAbortError(error: any): boolean {
  return (
    error?.name === "AbortError" ||
    error?.code === "ABORT_ERR" ||
    String(error?.message ?? "")
      .toLowerCase()
      .includes("abort")
  );
}
