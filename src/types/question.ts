export type QuestionType =
  | "text"
  | "single_select"
  | "multi_select"
  | "confirm";

export type QuestionRequest = {
  id: string;
  type: QuestionType;
  prompt: string;
  options?: string[];
};

export type QuestionAnswer = {
  id: string;
  answer: string | string[] | boolean;
};

export type QuestionHandler = (
  questions: QuestionRequest[],
) => Promise<QuestionAnswer[]>;
