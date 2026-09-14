import type {
  QuestionAnswer,
  QuestionHandler,
  QuestionRequest,
} from "../types/question.js";

export class Questions {
  private static handler: QuestionHandler | null = null;

  static subscribe(handler: QuestionHandler): () => void {
    this.handler = handler;

    return () => {
      if (this.handler === handler) {
        this.handler = null;
      }
    };
  }

  static async ask(questions: QuestionRequest[]): Promise<QuestionAnswer[]> {
    if (!this.handler) {
      throw new Error(
        "No question handler is registered for this session; ask_questions is unavailable right now.",
      );
    }

    return await this.handler(questions);
  }
}
