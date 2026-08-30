import OpenAI from "openai";
import type { Model } from "./model.js";

export type Message = {
  role: "user" | "assistant" | "system";
  content: MessageContent[] | string;
};

export type MessageContent =
  | {
      type: "text";
      text: string;
    }
  | {
      type: "image";
      url: string;
      detail?: "auto" | "low" | "high";
    }
  | {
      type: "file";
      url?: string;
      id?: string;
      path?: string;
    };
