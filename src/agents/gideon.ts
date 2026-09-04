import { OPENAI_DEFAULT_MODEL } from "../config.js";
import {
  Agent,
  run,
  RunToolApprovalItem,
  type StreamRunOptions,
} from "@openai/agents";
import { tools } from "../tools/registry.js";
import { GIDEON_INSTRUCTIONS } from "../instructions/GIDEON_INTRUCTIONS.js";
import { Designer } from "./designer.js";
import { Coder } from "./coder.js";
import {
  SessionStore,
  type CreateSessionOptions,
} from "../sessions/registry.js";
import type { ListSessionsOptions } from "../types/session.js";

/* -------------------------------------------------------------------------- */
/*                                   Gideon                                   */
/* -------------------------------------------------------------------------- */

export class Gideon {
  /* ----------------------------- ↓ Context ↓ */
  static readonly agent = new Agent<undefined>({
    name: "Gideon",
    instructions: GIDEON_INSTRUCTIONS,
    model: OPENAI_DEFAULT_MODEL,
    tools,
    handoffs: [Coder, Designer],
  });

  static readonly commands = new Map<string, string>();

  /* -------------------------------------------------------------------------- */
  /*                                   Methods                                  */
  /* -------------------------------------------------------------------------- */

  static registerCommand(name: string, prompt: string) {
    const commandName = this.normalizeCommandName(name);

    if (!commandName) {
      throw new Error("Command name cannot be empty.");
    }

    if (!prompt.trim()) {
      throw new Error(`Prompt for command '${commandName}' cannot be empty.`);
    }

    this.commands.set(commandName, prompt);
  }

  static async run(prompt: string, options?: StreamRunOptions) {
    /* ---------------------------------- Setup --------------------------------- */

    const controller = new AbortController();

    const sessionOptions: StreamRunOptions = {
      ...options,
      stream: true,
      signal: controller.signal,
    };

    const resolvedPrompt = this.resolveCommand(prompt) ?? prompt;

    if (sessionOptions.session) {
      SessionStore.autoTitle(
        await sessionOptions.session.getSessionId(),
        resolvedPrompt,
      );
    }

    let stream = await run(this.agent, resolvedPrompt, sessionOptions);

    let state = stream.state;

    /* --------------------------------- Methods -------------------------------- */

    const approve = async (interruption: RunToolApprovalItem) => {
      state.approve(interruption);

      stream = await run(this.agent, state, sessionOptions);

      state = stream.state;
    };

    const reject = async (interruption: RunToolApprovalItem) => {
      state.reject(interruption);

      stream = await run(this.agent, state, sessionOptions);

      state = stream.state;
    };

    const cancel = () => controller.abort();

    /* --------------------------------- Return --------------------------------- */

    return {
      approve,
      reject,
      cancel,

      get stream() {
        return stream;
      },

      get completed() {
        return stream.completed;
      },

      get textStream() {
        return stream.toTextStream({
          compatibleWithNodeStreams: true,
        });
      },

      get interruptions() {
        return stream.interruptions;
      },
    };
  }

  /* -------------------------------------------------------------------------- */
  /*                                  Sessions                                  */
  /* -------------------------------------------------------------------------- */

  static createSession(options?: CreateSessionOptions) {
    return SessionStore.create(options);
  }

  static resumeSession(sessionId: string, options?: CreateSessionOptions) {
    return SessionStore.resume(sessionId, options);
  }

  static listSessions(options?: ListSessionsOptions) {
    return SessionStore.list(options);
  }

  static deleteSession(sessionId: string) {
    return SessionStore.delete(sessionId);
  }

  static renameSession(sessionId: string, title: string | null) {
    SessionStore.rename(sessionId, title);
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Private                                  */
  /* -------------------------------------------------------------------------- */
  private static normalizeCommandName(name: string) {
    return name.trim().replace(/^\/+/, "");
  }

  private static resolveCommand(input: string) {
    const match = /^\/([^\s]+)(?:\s+([\s\S]*))?$/.exec(input.trim());

    if (!match) {
      return undefined;
    }

    const commandName = match[1];

    if (commandName === undefined) {
      return undefined;
    }

    const commandPrompt = this.commands.get(commandName);

    if (commandPrompt === undefined) {
      return undefined;
    }

    const argumentsPrompt = match[2]?.trim();

    return argumentsPrompt
      ? `${commandPrompt}\n\n${argumentsPrompt}`
      : commandPrompt;
  }
}
