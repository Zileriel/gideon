import { Gideon } from "../agents/gideon.js";
import { Activity } from "../utils/activity.js";
import { Console } from "../utils/console.js";
import {
  isOpenAIResponsesRawModelStreamEvent,
  MemorySession,
} from "@openai/agents";

type ActiveRun = Awaited<ReturnType<typeof Gideon.run>>;

export class ChatMode {
  readonly kind = "chat" as const;
  private readonly session = new MemorySession();

  private activeRun: ActiveRun | null = null;

  constructor(private readonly display: Console) {}

  async send(prompt: string): Promise<void> {
    const runResult = await Gideon.run(prompt, { session: this.session });
    this.activeRun = runResult;
    let needsTextSeparator = false;

    this.display.startGideonLine();
    try {
      for await (const event of runResult.stream) {
        if (
          event.type === "raw_model_stream_event" &&
          isOpenAIResponsesRawModelStreamEvent(event)
        ) {
          const data = event.data.event;

          if (data.type === "response.reasoning_summary_text.delta") {
            Activity.update(data.delta);
          }

          if (
            data.type === "response.output_item.done" &&
            data.item.type === "function_call"
          ) {
            needsTextSeparator = true;
          }

          if (data.type === "response.output_text.delta") {
            this.display.stopGideonSpinner();

            if (needsTextSeparator) {
              this.display.write("\n");
              needsTextSeparator = false;
            }

            this.display.write(data.delta);
          }
        }
      }

      await runResult.completed;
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
