import OpenAI from "openai";

export type Model = NonNullable<OpenAI.Responses.ResponseCreateParams["model"]>;
