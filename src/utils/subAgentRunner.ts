import {
  run,
  isOpenAIResponsesRawModelStreamEvent,
  type Agent,
} from "@openai/agents";
import { Activity } from "../utils/activity.js";
import { withRateLimitRetry } from "../utils/rateLimit.js";
import { Logger } from "../utils/logger.js";

export async function runSubAgent(
  agent: Agent<any>,
  prompt: string,
  label: string,
): Promise<string> {
  try {
    const stream = await withRateLimitRetry(() =>
      run(agent, prompt, { stream: true, maxTurns: 50 }),
    );

    for await (const event of stream) {
      if (
        event.type === "raw_model_stream_event" &&
        isOpenAIResponsesRawModelStreamEvent(event)
      ) {
        const data = event.data.event;

        if (data.type === "response.reasoning_summary_text.delta") {
          Activity.update(`${label}: ${data.delta}`);
        }

        if (
          data.type === "response.output_item.done" &&
          data.item.type === "function_call"
        ) {
          Activity.update(`${label}: using ${data.item.name}`);
        }
      }
    }

    await stream.completed;

    return stream.finalOutput ?? "";
  } catch (error) {
    Logger.error(
      "subagent",
      `${label} failed`,
      error instanceof Error ? error : new Error(String(error)),
    );
    throw error;
  } finally {
    Activity.stop();
  }
}
