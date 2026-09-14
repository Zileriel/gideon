import { Gideon } from "../agents/gideon.js";
import { Activity } from "../utils/activity.js";
import { Console } from "../utils/console.js";
import {
  isOpenAIResponsesRawModelStreamEvent,
  MemorySession,
} from "@openai/agents";
import { isRateLimitError } from "../utils/error.js";
import { isAbortError, openaiError } from "../utils/error.js";
import inquirer from "inquirer";
import type { QuestionAnswer, QuestionRequest } from "../types/question.js";

type ActiveRun = Awaited<ReturnType<typeof Gideon.run>>;

export class ChatMode {
  readonly kind = "chat" as const;
  private readonly session = new MemorySession();
  private readonly unsubscribeQuestions: () => void;

  private activeRun: ActiveRun | null = null;

  constructor(private readonly display: Console) {
    this.unsubscribeQuestions = Gideon.onQuestion((questions) =>
      this.handleQuestions(questions),
    );
  }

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
      } else if (isRateLimitError(error)) {
        this.stop();
      } else {
        this.display.error(`[Chat Error]: ${openaiError(error)}`);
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

  dispose(): void {
    this.unsubscribeQuestions();
  }

  /* -------------------------------------------------------------------------- */
  /*                                  Questions                                 */
  /* -------------------------------------------------------------------------- */

  private async handleQuestions(
    questions: QuestionRequest[],
  ): Promise<QuestionAnswer[]> {
    this.display.endGideonLine();

    const answers: QuestionAnswer[] = [];

    for (const question of questions) {
      answers.push(await this.promptQuestion(question));
    }

    return answers;
  }

  private async promptQuestion(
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

      case "text":
      default: {
        const { value } = await inquirer.prompt([
          { type: "input", name: "value", message: question.prompt },
        ]);

        return { id: question.id, answer: value };
      }
    }
  }
}
