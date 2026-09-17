import {
  Agent,
  run,
  RunToolApprovalItem,
  isOpenAIResponsesRawModelStreamEvent,
  type StreamRunOptions,
} from "@openai/agents";
import { OPENAI_DEFAULT_MODEL } from "../config.js";
import { realtimeTools, tools } from "../tools/registry.js";
import { GIDEON_INSTRUCTIONS } from "../instructions/GIDEON_INTRUCTIONS.js";
import {
  SessionStore,
  type CreateSessionOptions,
} from "../db/stores/session.js";
import type { ListSessionsOptions } from "../types/session.js";
import OpenAI from "../integrations/openai.js";
import speaker from "@audio/speaker";
import { RealtimeAgent } from "@openai/agents/realtime";
import { Scheduler } from "../integrations/scheduler.js";
import { Notifications } from "../integrations/notifications.js";
import { normalizeTextChunk } from "../utils/text.js";
import { Github } from "../integrations/mcp/github.js";
import type {
  CreateMemoryOptions,
  ListMemoriesOptions,
} from "../types/memory.js";
import { MemoryStore } from "../db/stores/memory.js";
import { PersonalityStore } from "../db/stores/personality.js";
import { buildContext } from "../utils/buildContext.js";
import type { GideonContext } from "../types/context.js";
import { Questions } from "../utils/questions.js";
import type {
  QuestionAnswer,
  QuestionHandler,
  QuestionRequest,
} from "../types/question.js";
import { withRateLimitRetry } from "../utils/rateLimit.js";
import { Powerpoint } from "../integrations/mcp/powerpoint.js";
import { Logger } from "../utils/logger.js";
import { GideonCall } from "./realtime.js";
import { Figma } from "../integrations/mcp/figma.js";
import { SubAgentEvents } from "../sub-agents/subAgentEvents.js";
import type { SubAgentEventListener } from "../types/subagent.js";
import { SubAgentJobs } from "../sub-agents/subAgentJobs.js";
import { EventEmitter } from "node:events";
import type { GideonRunEvent, GideonRunHandle } from "../types/run.js";
import { isAbortError } from "../utils/error.js";

/* -------------------------------------------------------------------------- */
/*                                   Gideon                                   */
/* -------------------------------------------------------------------------- */

export type ApprovalPolicy = (
  interruption: RunToolApprovalItem,
) => Promise<"approve" | "reject"> | "approve" | "reject";
const autoApprove: ApprovalPolicy = () => "approve";

const MANUAL_APPROVAL = Symbol("gideon.manual-approval");

export class Gideon {
  static readonly manualApproval = MANUAL_APPROVAL as unknown as ApprovalPolicy;

  static readonly agent = new Agent<GideonContext>({
    name: "Gideon",
    instructions: GIDEON_INSTRUCTIONS,
    model: OPENAI_DEFAULT_MODEL,
    modelSettings: {
      reasoning: { effort: "low", summary: "concise" },
    },
    tools,
    mcpServers: [Github.server, Powerpoint.server, Figma.server],
  });

  static readonly realtime = new RealtimeAgent<GideonContext>({
    name: "Gideon",
    instructions: GIDEON_INSTRUCTIONS,
    tools: realtimeTools,
    mcpServers: [Github.server, Powerpoint.server, Figma.server],
  });

  static readonly commands = new Map<string, string>();

  private static _audioQueue: Buffer[] = [];
  private static _isPlayingAudio = false;
  static activeCall: GideonCall | null = null;

  /* -------------------------------------------------------------------------- */
  /*                              Getters / Setters                             */
  /* -------------------------------------------------------------------------- */

  static get personality() {
    return PersonalityStore.load();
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

  static async run(
    prompt: string,
    options: Record<string, any> = {},
    approvalPolicy: ApprovalPolicy = autoApprove,
  ): Promise<GideonRunHandle> {
    const controller = new AbortController();

    const emitter = new EventEmitter();
    emitter.setMaxListeners(0);

    const pendingApprovals = new Map<
      RunToolApprovalItem,
      (decision: "approve" | "reject") => void
    >();

    const sessionId: string | null = options.session
      ? await options.session.getSessionId()
      : null;

    const context = await buildContext(sessionId);

    const sessionOptions: StreamRunOptions<GideonContext> = {
      ...options,
      context,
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

    const emit = (event: GideonRunEvent) => emitter.emit("event", event);

    let currentStream: any;
    let currentState: any;

    const drain = async (streamResult: any) => {
      currentStream = streamResult;

      for await (const event of streamResult) {
        if (
          event.type !== "raw_model_stream_event" ||
          !isOpenAIResponsesRawModelStreamEvent(event)
        ) {
          continue;
        }
        const data = event.data.event;

        if (data.type === "response.reasoning_summary_text.delta") {
          emit({ type: "reasoning", delta: data.delta });
        }
        if (
          data.type === "response.output_item.done" &&
          data.item.type === "function_call"
        ) {
          emit({ type: "tool_call", toolName: data.item.name });
        }
        if (data.type === "response.output_text.delta") {
          emit({ type: "text", delta: data.delta });
        }
      }

      await streamResult.completed;
      currentState = streamResult.state;
    };

    const resolveDecision = async (
      interruption: RunToolApprovalItem,
    ): Promise<"approve" | "reject"> => {
      emit({ type: "interruption", interruption });

      if ((approvalPolicy as unknown) === MANUAL_APPROVAL) {
        return new Promise((resolve) =>
          pendingApprovals.set(interruption, resolve),
        );
      }

      try {
        return await approvalPolicy(interruption);
      } catch (error) {
        Logger.error(
          "gideon.approval",
          `Approval policy threw for "${(interruption as any).rawItem?.name ?? interruption.type}", rejecting.`,
          error,
        );
        return "reject";
      }
    };

    const completedPromise = (async () => {
      emit({ type: "started" });

      try {
        await drain(
          await withRateLimitRetry(() =>
            run(this.agent, resolvedPrompt, sessionOptions),
          ),
        );

        let guard = 0;
        while (
          currentStream.interruptions &&
          currentStream.interruptions.length > 0
        ) {
          if (++guard > 25) {
            Logger.error(
              "gideon.approval",
              "Too many consecutive interruptions — stopping to avoid a loop.",
            );
            break;
          }

          for (const interruption of currentStream.interruptions) {
            const decision = await resolveDecision(interruption);
            pendingApprovals.delete(interruption);

            Logger.info(
              "gideon.approval",
              `${decision === "approve" ? "Approved" : "Rejected"} "${(interruption as any).rawItem?.name ?? interruption.type}"`,
            );

            if (decision === "approve") currentState.approve(interruption);
            else currentState.reject(interruption);
          }

          await drain(
            await withRateLimitRetry(() =>
              run(this.agent, currentState, sessionOptions),
            ),
          );
        }

        emit({ type: "completed", output: currentStream.finalOutput ?? "" });
      } catch (error) {
        if (isAbortError(error)) {
          emit({ type: "cancelled" });
        } else {
          const message =
            error instanceof Error ? error.message : String(error);
          Logger.error("gideon.run", message, error);
          emit({ type: "error", error: message });
        }
      }
    })();

    return {
      onEvent(listener) {
        emitter.on("event", listener);
        return () => emitter.off("event", listener);
      },

      on(eventType, listener) {
        const wrapped = (event: GideonRunEvent) => {
          if (event.type === eventType) listener(event as any);
        };

        emitter.on("event", wrapped);
        return () => emitter.off("event", wrapped);
      },

      approve: (interruption) =>
        pendingApprovals.get(interruption)?.("approve"),
      reject: (interruption) => pendingApprovals.get(interruption)?.("reject"),
      cancel: () => controller.abort(),

      get stream() {
        return currentStream;
      },
      get completed() {
        return completedPromise;
      },
      get textStream() {
        return currentStream?.toTextStream({
          compatibleWidthNodeStreams: true,
        });
      },
      get interruptions() {
        return currentStream?.interruptions ?? [];
      },
    };
  }

  private static async resolveInterruptions(
    stream: any,
    state: any,
    sessionOptions: StreamRunOptions<GideonContext>,
    approvalPolicy: ApprovalPolicy,
  ) {
    let guard = 0;

    while (stream.interruptions && stream.interruptions.length > 0) {
      if (++guard > 25) {
        Logger.error(
          "gideon.approval",
          "Too many consecutive interruptions — stopping to avoid a loop.",
        );
        break;
      }

      for (const interruption of stream.interruptions) {
        const label =
          (interruption as any).rawItem?.name ??
          (interruption as any).agent?.name ??
          interruption.type;

        let decision: "approve" | "reject";
        try {
          decision = await approvalPolicy(interruption);
        } catch (error) {
          Logger.error(
            "gideon.approval",
            `Approval policy threw for "${label}", rejecting.`,
            error,
          );
          decision = "reject";
        }

        Logger.info(
          "gideon.approval",
          `${decision === "approve" ? "Approved" : "Rejected"} "${label}"`,
        );

        if (decision === "approve") state.approve(interruption);
        else state.reject(interruption);
      }

      stream = await withRateLimitRetry(() =>
        run(this.agent, state, sessionOptions),
      );
      state = stream.state;
    }

    return { stream, state };
  }

  static async startCall(): Promise<GideonCall> {
    const context = await buildContext();
    const call = new GideonCall(this.realtime, context, () =>
      this.waitForAudio(),
    );

    const unsubscribe = SubAgentJobs.onCompletion((job) => {
      void call
        .announceBackgroundJob(job)
        .catch((error) =>
          Logger.error(
            "call.subagent",
            "Failed to announce background job",
            error,
          ),
        );
    });
    call.once("ended", unsubscribe);

    await call.connect();
    return call;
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
  /*                                  Questions                                 */
  /* -------------------------------------------------------------------------- */

  static onQuestion(handler: QuestionHandler): () => void {
    return Questions.subscribe(handler);
  }

  static async askQuestions(
    questions: QuestionRequest[],
  ): Promise<QuestionAnswer[]> {
    return await Questions.ask(questions);
  }

  /* -------------------------------------------------------------------------- */
  /*                              Sub-Agent Events                              */
  /* -------------------------------------------------------------------------- */
  static onSubAgentEvent(listener: SubAgentEventListener): () => void {
    return SubAgentEvents.subscribe(listener);
  }

  /* -------------------------------------------------------------------------- */
  /*                                    Memory                                  */
  /* -------------------------------------------------------------------------- */

  static createMemory(options: CreateMemoryOptions) {
    return MemoryStore.create(options);
  }

  static updateMemory(
    memoryId: string,
    patch: { summary?: string; content?: string },
  ) {
    return MemoryStore.update(memoryId, patch);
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
