import { createInterface } from "node:readline";
import { Gideon } from "../agents/gideon.js";
import { Console, PROMPT_PREFIX } from "./display.js";
import {
  handleSigint,
  registerActiveSession,
  unregisterActiveSession,
} from "./state.js";
import { isAbortError, openaiError } from "../utils/error.js";
import { Logger } from "../utils/logger.js";

export async function runCall(display: Console): Promise<void> {
  let cancelled = false;
  let closeLine: (() => void) | null = null;

  const call = await Gideon.startCall();
  Gideon.activeCall = call;

  let currentSpeaker: "gideon" | "user" | null = null;

  call.on("assistant:delta", (text) => {
    if (currentSpeaker !== "gideon") {
      display.startGideonLine();
      currentSpeaker = "gideon";
    }
    display.stopGideonSpinner();
    display.write(text);
  });
  call.on("assistant:done", () => {
    display.endGideonLine();
    currentSpeaker = null;
  });
  call.on("user:delta", (text) => {
    if (currentSpeaker !== "user") {
      display.startUserLine();
      currentSpeaker = "user";
    }
    display.write(text);
  });
  call.on("user:done", () => {
    display.endUserLine();
    currentSpeaker = null;
  });
  call.on("audio", (chunk) => Gideon.queueAudio(chunk));
  call.on("error", (error) => Logger.error("call", openaiError(error), error));

  registerActiveSession({
    cancel: () => {
      cancelled = true;
      closeLine?.();
      void call.end();
    },
  });

  try {
    await call.startMicrophone();

    while (!cancelled) {
      const rl = createInterface({
        input: process.stdin,
        output: process.stdout,
        terminal: true,
      });
      closeLine = () => rl.close();

      const prompt = await new Promise<string>((resolve) => {
        rl.on("SIGINT", () => {
          handleSigint();
          rl.close();
        });
        rl.question(PROMPT_PREFIX, (answer) => {
          rl.close();
          resolve(answer);
        });
      });

      closeLine = null;
      if (cancelled) break;

      const trimmed = prompt.trim().toLowerCase();
      if (trimmed === "exit" || trimmed === "menu") break;
      if (!prompt.trim()) continue;

      try {
        await call.send(prompt);
        await Gideon.waitForAudio();
      } catch (error) {
        if (!isAbortError(error)) {
          Logger.error("call", openaiError(error), error);
          display.error(`[Call error]: ${openaiError(error)}`);
        }
      }
    }
  } finally {
    await call.end();
    Gideon.activeCall = null;
    unregisterActiveSession();
  }
}
