import OpenAI from "openai";
import { ROUTER_MODEL } from "../config.js";
import { ROUTER_INSTRUCTIONS } from "../core/instructions.js";
import AI from "../core/openai.js";
import type { Context } from "../types/context.js";
import type { Model } from "../types/model.js";

export class Router {
  static readonly model: Model = ROUTER_MODEL;
  static readonly instructions: string = ROUTER_INSTRUCTIONS;

  static async getAutomaticModel(
    context: Context,
    models: Model[],
  ): Promise<Model> {
    const response = await AI.sendRequest({
      model: Router.model,
      instructions: Router.instructions,
      input: context.messages,
      stream: false,
      text: {
        format: {
          type: "json_schema",
          name: "model_selection",
          strict: true,
          schema: {
            type: "object",
            properties: {
              model: {
                type: "string",
                enum: models,
              },
            },
            required: ["model"],
            additionalProperties: false,
          },
        },
      },
    });

    const model = JSON.parse(response.output_text).model;

    if (!model || !models.includes(model)) {
      throw new Error("Router returned an invalid model.");
    }

    return model;
  }
}
