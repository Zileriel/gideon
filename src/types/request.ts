import type OpenAI from "openai";
import type { Stream as Streaming } from "openai/streaming";
import type { Message } from "./message.ts";
import type { Model } from "./model.ts";

export type Response = OpenAI.Responses.Response;
export type Stream = Streaming<OpenAI.Responses.ResponseStreamEvent>;

export type RequestOptions = NonStreamOptions | StreamOptions;

export type NonStreamOptions = Options & {
  stream?: false | null;
};

export type StreamOptions = Options & {
  stream: true;
};

export type Options = Omit<
  OpenAI.Responses.ResponseCreateParams,
  "input" | "model"
> & {
  input: Message[];
  model: Model;
};
