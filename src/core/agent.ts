import { Router } from "../router/agent.js";
import type { Context } from "../types/context.js";
import type { Message } from "../types/message.js";
import type { Model } from "../types/model.js";
import type { RequestOptions } from "../types/request.js";
import AI from "./openai.js";

export class Agent {
  public name: string;
  public description: string;
  public instructions?: string;

  public model: Model | Model[];

  constructor(
    name: string,
    description: string,
    model: string | string[],
    instructions: string = "",
  ) {
    this.name = name;
    this.description = description;
    this.instructions = instructions;
    this.model = model;
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Public                                   */
  /* -------------------------------------------------------------------------- */

  async run(options: RequestOptions) {
    const context = this.getContext(options);
    const models = Array.isArray(this.model) ? this.model : [this.model];

    const model =
      models.length === 1
        ? models[0]
        : await Router.getAutomaticModel(context, models);

    if (!model) throw new Error("Agent has no model configured.");

    return AI.sendRequest({
      ...options,
      model,
      stream: false,
    });
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Private                                  */
  /* -------------------------------------------------------------------------- */

  /**
   * Builds the context for a request by limiting the conversation history
   * to the specified number of most recent messages.
   *
   * @param options - The request options containing the conversation messages.
   * @param historyLimit - The maximum number of recent messages to include.
   * @returns The context containing the selected conversation history.
   */
  private getContext(options: RequestOptions, historyLimit = 3): Context {
    if (!Array.isArray(options.input)) {
      return { messages: [] };
    }

    return {
      messages: options.input.slice(-historyLimit) as Message[],
    };
  }
}
