import {
  run,
  isOpenAIResponsesRawModelStreamEvent,
  type Agent,
} from "@openai/agents";
import { randomUUID } from "node:crypto";
import { Activity } from "../utils/activity.js";
import { SubAgentEvents } from "../utils/subAgentEvents.js";
import { withRateLimitRetry } from "../utils/rateLimit.js";
import { Logger } from "../utils/logger.js";

export async function runSubAgent(
  agent: Agent<any>,
  prompt: string,
  label: string,
): Promise<string> {
  const runId = randomUUID();
  SubAgentEvents.emit({ type: "started", agent: label, runId, prompt });

  try {
    const stream = await withRateLimitRetry(() =>
      run(agent, prompt, { stream: true, maxTurns: 50 }),
    );

    for await (const event of stream) {
      if (
        event.type !== "raw_model_stream_event" ||
        !isOpenAIResponsesRawModelStreamEvent(event)
      ) {
        continue;
      }

      const data = event.data.event;

      if (data.type === "response.reasoning_summary_text.delta") {
        Activity.update(`${label}: ${data.delta}`);
        SubAgentEvents.emit({
          type: "reasoning",
          agent: label,
          runId,
          delta: data.delta,
        });
      }

      if (
        data.type === "response.output_item.done" &&
        data.item.type === "function_call"
      ) {
        Activity.update(`${label}: using ${data.item.name}`);
        SubAgentEvents.emit({
          type: "tool_call",
          agent: label,
          runId,
          toolName: data.item.name,
        });
      }

      if (data.type === "response.output_text.delta") {
        SubAgentEvents.emit({
          type: "text",
          agent: label,
          runId,
          delta: data.delta,
        });
      }
    }

    await stream.completed;

    const output = stream.finalOutput ?? "";

    SubAgentEvents.emit({ type: "completed", agent: label, runId, output });

    return output;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    Logger.error(
      "subagent",
      `${label} failed`,
      error instanceof Error ? error : new Error(message),
    );
    SubAgentEvents.emit({ type: "error", agent: label, runId, error: message });

    throw error;
  } finally {
    Activity.stop();
  }
}
