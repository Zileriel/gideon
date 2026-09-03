import { OPENAI_DEFAULT_MODEL } from "../config.js";
import {
  Agent,
  MemorySession,
  run,
  RunToolApprovalItem,
  type StreamRunOptions,
} from "@openai/agents";
import { tools } from "../tools/registry.js";
import { GIDEON_INSTRUCTIONS } from "../instructions/GIDEON_INTRUCTIONS.js";
import { Designer } from "./designer.js";
import { Coder } from "./coder.js";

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

  /* -------------------------------------------------------------------------- */
  /*                                   Methods                                  */
  /* -------------------------------------------------------------------------- */

  static async run(prompt: string, options?: StreamRunOptions) {
    /* ---------------------------------- Setup --------------------------------- */

    const controller = new AbortController();

    const sessionOptions: StreamRunOptions = {
      ...options,
      stream: true,
      signal: controller.signal,
    };

    let stream = await run(this.agent, prompt, sessionOptions);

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

  static createSession(
    options?: ConstructorParameters<typeof MemorySession>[0],
  ) {
    return new MemorySession(options);
  }
}
