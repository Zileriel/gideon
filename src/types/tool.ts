import type OpenAI from "openai";

export type Tool = CustomTool | BuiltInTool;

export type OpenAITool =
  | OpenAI.Responses.FunctionTool
  | OpenAI.Responses.NamespaceTool
  | BuiltInTool;

export type CustomTool<
  TArgs extends Record<string, unknown> = Record<string, unknown>,
> = {
  type: "function";
  name: string;
  description: string;
  strict?: true;
  parameters: FunctionParameters;
  execute: (args: TArgs) => ReturnObject | Promise<ReturnObject>;
};

type FunctionParameters = {
  type: "object";
  properties: Record<string, unknown>;
  required?: string[];
  additionalProperties?: boolean;
};

export type BuiltInTool = WebSearch | FileSearch | ToolSearch | NamespaceTool;

export type WebSearch = {
  type: "web_search";
};

export type FileSearch = {
  type: "file_search";
  vector_store_ids: string[];
};

export type ToolSearch = {
  type: "tool_search";
};

export type NamespaceTool = OpenAI.Responses.NamespaceTool;

export type ReturnObject =
  | {
      success: true;
      data?: unknown;
      error?: never;
    }
  | {
      success: false;
      data?: never;
      error: string;
    };
