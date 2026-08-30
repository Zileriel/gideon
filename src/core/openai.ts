import type { MessageContent, Message } from "../types/message.ts";
import type {
  RequestOptions,
  NonStreamOptions,
  StreamOptions,
  Response,
  Stream,
} from "../types/request.js";
import { IMAGE_GENERATION_MODEL } from "../config.js";
import OpenAI from "openai";
import fs from "node:fs";
import type { CustomTool, OpenAITool } from "../types/tool.js";

export default class AI {
  private static readonly client: OpenAI = new OpenAI();

  /* -------------------------------------------------------------------------- */
  /*                                   Public                                   */
  /* -------------------------------------------------------------------------- */

  /**
   * Creates a response using the OpenAI API with the provided options.
   * @param options - The options for creating the response, including the input messages.
   * @returns A promise that resolves to the created response from the OpenAI API.
   */
  static async sendRequest(options: NonStreamOptions): Promise<Response>;
  static async sendRequest(options: StreamOptions): Promise<Stream>;
  static async sendRequest(
    options: RequestOptions,
  ): Promise<Response | Stream> {
    const input = await AI.normalizeInput(options.input);

    return AI.client.responses.create({
      ...options,
      input,
    });
  }

  static async generateImage(prompt: string) {
    const result = await AI.images.generate({
      model: IMAGE_GENERATION_MODEL,
      prompt,
    });

    const image = result.data?.[0];

    return {
      data: image?.b64_json,
      url: image?.url,
    };
  }

  /**
   * Gets the images from the OpenAI API.
   * @returns The images from the OpenAI API.
   */
  static get images() {
    return AI.client.images;
  }

  /**
   * Gets the files from the OpenAI API.
   * @returns The files from the OpenAI API.
   */
  static get files() {
    return AI.client.files;
  }

  /**
   * Uploads a file to the OpenAI API for use in messages.
   * @param path - The local file path to the file to be uploaded.
   * @returns A promise that resolves to the uploaded file's metadata.
   *
   * ! In the future, check the cache for existing files to avoid duplicate uploads.
   */
  static async uploadFile(path: string) {
    return AI.files.create({
      file: fs.createReadStream(path),
      purpose: "user_data",
    });
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Helpers                                  */
  /* -------------------------------------------------------------------------- */

  static async normalizeInput(
    input: Message[] | OpenAI.Responses.ResponseInput,
  ): Promise<OpenAI.Responses.ResponseInput> {
    return Promise.all(
      input.map(async (item) => {
        if (!AI.isCustomMessage(item)) {
          return item;
        }

        if (typeof item.content === "string") {
          return {
            role: item.role,
            content: [
              {
                type: "input_text" as const,
                text: item.content,
              },
            ],
          };
        }

        const content = await Promise.all(
          item.content.map((content) => AI.normalizeContent(content)),
        );

        return {
          role: item.role,
          content,
        };
      }),
    );
  }

  static async normalizeContent(
    content: MessageContent,
  ): Promise<OpenAI.Responses.ResponseInputContent> {
    switch (content.type) {
      case "text":
        return {
          type: "input_text",
          text: content.text,
        };

      case "image":
        return {
          type: "input_image",
          image_url: content.url,
          detail: content.detail ?? "auto",
        };

      case "file":
        if ("id" in content) {
          return {
            type: "input_file",
            file_id: content.id,
          };
        }

        if ("url" in content) {
          return {
            type: "input_file",
            file_url: content.url,
          };
        }

        if (!("path" in content) || !content.path) {
          throw new Error("A local file path is required for file uploads.");
        }

        const file = await AI.uploadFile(content.path);

        return {
          type: "input_file",
          file_id: file.id,
        };
    }
  }

  static normalizeTools<TTool extends CustomTool<any>>(
    tools: TTool[],
  ): OpenAI.Responses.FunctionTool[] {
    return tools.map(({ execute: _execute, ...tool }) => ({
      ...tool,
      type: "function" as const,
      strict: tool.strict ?? false,
      parameters: {
        type: "object",
        properties: {
          arguments: tool.parameters,
          status: {
            type: ["string", "null"],
            description:
              "A concise, 3-5 word human-readable description of what you are doing.",
          },
        },
        required: ["arguments", "status"],
        additionalProperties: false,
      },
    }));
  }

  static isCustomMessage(
    item: Message | OpenAI.Responses.ResponseInputItem,
  ): item is Message {
    return (
      typeof item === "object" &&
      item !== null &&
      "role" in item &&
      "content" in item
    );
  }
}
