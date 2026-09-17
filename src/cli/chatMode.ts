import { createInterface } from "node:readline";
import inquirer from "inquirer";
import { Gideon } from "../agents/gideon.js";
import { Console, PROMPT_PREFIX } from "./display.js";
import {
  handleSigint,
  registerActiveSession,
  unregisterActiveSession,
} from "./state.js";
import { Logger } from "../utils/logger.js";
import { isAbortError, isRateLimitError, openaiError } from "../utils/error.js";
import { isOpenAIResponsesRawModelStreamEvent } from "@openai/agents";
import { Activity } from "../utils/activity.js";
import type { QuestionAnswer, QuestionRequest } from "../types/question.js";

function readLine(): { promise: Promise<string>; close: () => void } {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  let settled = false;

  const promise = new Promise<string>((resolve) => {
    const finish = (value: string) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    rl.on("SIGINT", () => {
      handleSigint();
      rl.close();
    });

    rl.once("close", () => finish(""));
    rl.question(PROMPT_PREFIX, (answer) => {
      finish(answer);
      rl.close();
    });
  });

  return { promise, close: () => rl.close() };
}

async function promptQuestion(
  question: QuestionRequest,
): Promise<QuestionAnswer> {
  switch (question.type) {
    case "confirm": {
      const { value } = await inquirer.prompt([
        { type: "confirm", name: "value", message: question.prompt },
      ]);
      return { id: question.id, answer: value };
    }
    case "single_select": {
      const { value } = await inquirer.prompt([
        {
          type: "select",
          name: "value",
          message: question.prompt,
          choices: question.options ?? [],
        },
      ]);
      return { id: question.id, answer: value };
    }
    case "multi_select": {
      const { value } = await inquirer.prompt([
        {
          type: "checkbox",
          name: "value",
          message: question.prompt,
          choices: question.options ?? [],
        },
      ]);
      return { id: question.id, answer: value };
    }
    default: {
      const { value } = await inquirer.prompt([
        { type: "input", name: "value", message: question.prompt },
      ]);
      return { id: question.id, answer: value };
    }
  }
}

export async function runChat(
  display: Console,
  session = Gideon.createSession(),
): Promise<void> {
  let cancelled = false;
  let closeLine: (() => void) | null = null;
  let activeRun: Awaited<ReturnType<typeof Gideon.run>> | null = null;

  registerActiveSession({
    cancel: () => {
      cancelled = true;
      activeRun?.cancel();
      closeLine?.();
    },
  });

  const unsubscribeQuestions = Gideon.onQuestion(async (questions) => {
    display.endGideonLine();
    const answers: QuestionAnswer[] = [];
    for (const q of questions) answers.push(await promptQuestion(q));
    return answers;
  });

  let openSubAgentRuns = 0;

  const unsubscribeSubAgents = Gideon.onSubAgentEvent((event) => {
    const prefix = display.getSubAgentPrefix(event.agent);

    switch (event.type) {
      case "started":
        openSubAgentRuns += 1;
        break;

      case "reasoning":
        Activity.update(`${event.delta}`);
        break;

      case "text":
        display.stopGideonSpinner();
        display.write(`${prefix} ${event.delta}`);
        break;

      case "completed":
        openSubAgentRuns = Math.max(0, openSubAgentRuns - 1);
        break;

      case "error":
        openSubAgentRuns = Math.max(0, openSubAgentRuns - 1);
        Logger.error(prefix, openaiError(event.error));
        break;
    }
  });

  try {
    while (!cancelled) {
      const { promise, close } = readLine();
      closeLine = close;
      const prompt = await promise;
      closeLine = null;

      if (cancelled) break;

      const trimmed = prompt.trim().toLowerCase();
      if (trimmed === "exit" || trimmed === "menu") break;
      if (!prompt.trim()) continue;

      display.startGideonLine();
      let needsTextSeparator = false;

      try {
        const runResult = await Gideon.run(prompt, { session });
        activeRun = runResult;

        for await (const event of runResult.stream) {
          if (
            event.type === "raw_model_stream_event" &&
            isOpenAIResponsesRawModelStreamEvent(event)
          ) {
            const data = event.data.event;
            if (data.type === "response.reasoning_summary_text.delta")
              Activity.update(data.delta);
            if (
              data.type === "response.output_item.done" &&
              data.item.type === "function_call"
            ) {
              needsTextSeparator = true;
            }
            if (data.type === "response.output_text.delta") {
              display.stopGideonSpinner();
              if (needsTextSeparator) {
                display.write("\n");
                needsTextSeparator = false;
              }
              display.write(data.delta);
            }
          }
        }

        await runResult.completed;
        display.endGideonLine();
      } catch (error: any) {
        if (isAbortError(error)) {
        } else if (isRateLimitError(error)) {
          display.warn("Rate limited — please try again shortly.");
        } else {
          Logger.error("chat", openaiError(error), error);
          display.error(`[Chat error]: ${openaiError(error)}`);
        }
      } finally {
        activeRun = null;
      }
    }
  } finally {
    unsubscribeQuestions();
    unsubscribeSubAgents();
    unregisterActiveSession();
  }
}
