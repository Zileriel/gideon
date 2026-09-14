import { tool } from "@openai/agents";
import { z } from "zod";
import { Gideon } from "../../agents/gideon.js";

const questionSchema = z.object({
  id: z
    .string()
    .describe("A short, unique identifier for this question, e.g. 'q1'."),
  type: z
    .enum(["text", "single_select", "multi_select", "confirm"])
    .describe(
      "The kind of question: free-text input, choosing one option, choosing multiple options, or a yes/no confirmation.",
    ),
  prompt: z.string().describe("The question text to show the user."),
  options: z
    .array(z.string())
    .optional()
    .describe(
      "Answer choices. Required for 'single_select' and 'multi_select' questions; ignored otherwise.",
    ),
});

export default tool({
  name: "ask_questions",
  description:
    "Ask the user one or more questions and wait for their answers before continuing. Use this when you're genuinely blocked on missing information, an ambiguous instruction, or a decision only the user can make. Supports free-text, single-choice, multi-choice, and yes/no confirmation questions in a single call.",

  parameters: z.object({
    questions: z
      .array(questionSchema)
      .min(1)
      .describe("The questions to ask, in the order they should be presented."),
  }),

  execute: async ({ questions }) => {
    try {
      const answers = await Gideon.askQuestions(questions);

      return { success: true, data: answers };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
