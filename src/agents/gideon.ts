import { OPENAI_DEFAULT_MODEL } from "../config.js";
import {
  Agent,
  run,
  RunToolApprovalItem,
  type StreamRunOptions,
} from "@openai/agents";
import { realtimeTools, tools } from "../tools/registry.js";
import { GIDEON_INSTRUCTIONS } from "../instructions/GIDEON_INTRUCTIONS.js";
import {
  SessionStore,
  type CreateSessionOptions,
} from "../sessions/registry.js";
import type { ListSessionsOptions } from "../types/session.js";
import OpenAI from "../integrations/openai.js";
import speaker from "@audio/speaker";
import { RealtimeAgent, RealtimeSession } from "@openai/agents/realtime";
import { Scheduler } from "../integrations/scheduler.js";
import { Notifications } from "../integrations/notifications.js";
import { normalizeTextChunk } from "../utils/text.js";
import { Github } from "../integrations/mcp/github.js";
import { CoderHandoff, DesignerHandoff } from "./router.js";
import type {
  CreateMemoryOptions,
  ListMemoriesOptions,
} from "../types/memory.js";
import { MemoryStore } from "../memory/registry.js";

/* -------------------------------------------------------------------------- */
/*                                   Gideon                                   */
/* -------------------------------------------------------------------------- */

export class Gideon {
  /* ----------------------------- ↓ Context ↓ */
  static readonly agent = new Agent<undefined>({
    name: "Gideon",
    instructions: GIDEON_INSTRUCTIONS,
    model: OPENAI_DEFAULT_MODEL,
    modelSettings: {
      reasoning: { effort: "low", summary: "concise" },
    },
    tools,
    mcpServers: [Github.server],
    handoffs: [CoderHandoff, DesignerHandoff],
  });

  static readonly realtime = new RealtimeAgent({
    name: "Gideon",
    instructions: GIDEON_INSTRUCTIONS,
    tools: realtimeTools,
  });

  static readonly commands = new Map<string, string>();

  private static _audioQueue: Buffer[] = [];
  private static _isPlayingAudio = false;
  private static _activeRealtimeSession: RealtimeSession<unknown> | null = null;

  /* -------------------------------------------------------------------------- */
  /*                              Getters / Setters                             */
  /* -------------------------------------------------------------------------- */

  static get realtimeSession() {
    return this._activeRealtimeSession;
  }

  static set realtimeSession(session) {
    this._activeRealtimeSession = session;
  }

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

  static async run(prompt: string, options = {}) {
    const controller = new AbortController();

    const sessionOptions: StreamRunOptions = {
      ...options,
      stream: true,
      maxTurns: 50,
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

  static async connect() {
    const session = new RealtimeSession(this.realtime, {
      model: "gpt-realtime-2.1-mini",
      transport: "websocket",
    });

    this.realtimeSession = session;
    return session;
  }

  /* -------------------------------------------------------------------------- */
  /*                                  Scheduler                                 */
  /* -------------------------------------------------------------------------- */

  static startScheduler(pollIntervalMs?: number) {
    Scheduler.setRunner(async (task) => {
      const session = task.sessionId
        ? this.resumeSession(task.sessionId)
        : undefined;

      const run = await this.run(
        task.prompt,
        session ? { session } : undefined,
      );

      let output = "";
      for await (const chunk of run.textStream) {
        output += normalizeTextChunk(chunk);
      }

      await run.completed;

      try {
        await Notifications.notify({
          title: task.name ?? "Scheduled task",
          body: output || "(no output)",
        });
      } catch {}

      return output;
    });

    Scheduler.start(pollIntervalMs);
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
  /*                                    Memory                                  */
  /* -------------------------------------------------------------------------- */

  static createMemory(options: CreateMemoryOptions) {
    return MemoryStore.create(options);
  }

  static getMemory(memoryId: string) {
    return MemoryStore.get(memoryId);
  }

  static findMemories(query: string, limit?: number) {
    return MemoryStore.find(query, limit);
  }

  static deleteMemory(memoryId: string) {
    return MemoryStore.delete(memoryId);
  }

  static listMemories(options?: ListMemoriesOptions) {
    return MemoryStore.list(options);
  }

  /* -------------------------------------------------------------------------- */
  /*                                     TTS                                    */
  /* -------------------------------------------------------------------------- */
  static async speak(text: string, voice = "cedar") {
    const response = await OpenAI.audio.speech.create({
      model: "gpt-4o-mini-tts",
      voice,
      input: text,
      response_format: "mp3",
    });

    const buffer = Buffer.from(await response.arrayBuffer());
    this.queueAudio(buffer);

    return buffer;
  }

  static readonly play = speaker({
    sampleRate: 24000,
    channels: 1,
    bitDepth: 16,

    bufferSize: 1024,
  });

  static queueAudio(buffer: Buffer) {
    this._audioQueue.push(buffer);

    if (!this._isPlayingAudio) {
      this.process_audioQueue();
    }
  }

  static async waitForAudio() {
    while (this._isPlayingAudio || this._audioQueue.length > 0) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    await new Promise<void>((resolve) => {
      this.play.flush(resolve);
    });
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Private                                  */
  /* -------------------------------------------------------------------------- */

  private static async process_audioQueue() {
    this._isPlayingAudio = true;

    try {
      while (this._audioQueue.length > 0) {
        const chunk = this._audioQueue.shift();

        if (!chunk) continue;

        try {
          await new Promise<void>((resolve, reject) => {
            this.play(chunk, (error?) => {
              if (error) {
                reject(error);
              } else {
                resolve();
              }
            });
          });
        } catch (error) {
          console.error("Audio chunk playback failed, continuing:", error);
        }
      }
    } finally {
      this._isPlayingAudio = false;
    }
  }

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
