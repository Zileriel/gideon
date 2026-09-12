import inquirer from "inquirer";
import chalk from "chalk";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
import { Typewriter } from "./integrations/typewritter.js";
import { Console, PROMPT_PREFIX } from "./utils/console.js";
import { ChatMode } from "./modes/chat.js";
import { RealtimeMode } from "./modes/realtime.js";
import { Gideon } from "./agents/gideon.js";
export { normalizeTextChunk } from "./utils/text.js";

/* -------------------------------------------------------------------------- */
/*                                   Banner                                   */
/* -------------------------------------------------------------------------- */

type Mode = ChatMode | RealtimeMode;
type MenuChoice = "chat" | "call" | "exit";

export function parseMenuChoice(input: string): MenuChoice | null {
  const normalized = input.trim().toLowerCase();

  if (normalized === "chat") return "chat";
  if (normalized === "call") return "call";
  if (normalized === "exit") return "exit";

  return null;
}

const BANNER = chalk.magenta.bold(`
   ██████╗ ██╗██████╗ ███████╗ ██████╗ ███╗   ██╗  
  ██╔════╝ ██║██╔══██╗██╔════╝██╔═══██╗████╗  ██║  
  ██║  ███╗██║██║  ██║█████╗  ██║   ██║██╔██╗ ██║   
  ██║   ██║██║██║  ██║██╔══╝  ██║   ██║██║╚██╗██║   
  ╚██████╔╝██║██████╔╝███████╗╚██████╔╝██║ ╚████║  
   ╚═════╝ ╚═╝╚═════╝ ╚══════╝ ╚═════╝ ╚═╝  ╚═══╝  
                 AI Desktop Agent
`);

const HELP = chalk.gray(`
Commands:
  settings  -  Open settings (switch mode)
  exit      -  Exit Gideon
`);

/* -------------------------------------------------------------------------- */
/*                               Helper methods                               */
/* -------------------------------------------------------------------------- */

function readPrompt(): Promise<string> {
  return new Promise((resolve, reject) => {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });

    rl.on("SIGINT", () => {
      rl.close();
      reject(Object.assign(new Error("SIGINT"), { name: "ExitPromptError" }));
    });

    rl.question(PROMPT_PREFIX, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

async function showMenu(): Promise<MenuChoice> {
  const { choice } = await inquirer.prompt([
    {
      type: "select",
      name: "choice",
      message: "Choose a mode",
      choices: [
        { name: "Chat", value: "chat" },
        { name: "Call", value: "call" },
        { name: "Exit", value: "exit" },
      ],
    },
  ]);

  return choice;
}

async function runChatMode(mode: ChatMode): Promise<void> {
  while (true) {
    try {
      const prompt = await readPrompt();
      const input = prompt.trim().toLowerCase();

      if (input === "exit" || input === "menu") {
        return;
      }

      await mode.send(prompt);
    } catch (error: any) {
      if (isPromptAbort(error)) {
        return;
      }

      throw error;
    }
  }
}

async function runCallMode(mode: RealtimeMode): Promise<void> {
  while (true) {
    try {
      const prompt = await readPrompt();
      const input = prompt.trim().toLowerCase();

      if (input === "exit" || input === "menu") {
        return;
      }

      await mode.send(prompt);
    } catch (error: any) {
      if (isPromptAbort(error)) {
        return;
      }

      throw error;
    }
  }
}

export function isPromptAbort(error: any): boolean {
  return (
    error?.name === "ExitPromptError" ||
    error?.name === "AbortPromptError" ||
    error?.name === "AbortError" ||
    error?.code === "ERR_EOF" ||
    error?.message?.includes("SIGINT") ||
    error?.message?.includes("aborted")
  );
}

/* -------------------------------------------------------------------------- */
/*                                    Main                                    */
/* -------------------------------------------------------------------------- */

export async function main() {
  console.log(BANNER);
  console.log(HELP);

  Gideon.startScheduler();

  const typewriter = new Typewriter(50);
  const display = new Console();

  let mode: Mode | null = null;
  let exit = false;

  const stopEverything = () => {
    if (mode instanceof ChatMode) mode.stop();
    if (mode instanceof RealtimeMode) mode.close();
    typewriter.cancel();
    display.stopGideonSpinner();
    mode = null;
  };

  process.on("SIGINT", () => {
    if (mode === null) {
      exit = true;
      display.warn("\nExiting Gideon.");
      return;
    }

    stopEverything();
    display.warn("\nBack to the menu.");
  });

  while (!exit) {
    try {
      const choice = await showMenu();

      if (choice === "exit") {
        stopEverything();
        exit = true;
        continue;
      }

      if (choice === "chat") {
        mode = new ChatMode(typewriter, display);
        await runChatMode(mode);
        stopEverything();
        continue;
      }

      if (choice === "call") {
        mode = new RealtimeMode(typewriter, display);
        await mode.connect();
        await mode.startCall();
        await runCallMode(mode);
        stopEverything();
        continue;
      }
    } catch (error: any) {
      if (isPromptAbort(error)) {
        if (mode === null) {
          exit = true;
          display.warn("\nExiting Gideon.");
          continue;
        }
        stopEverything();
        display.warn("\nBack to the menu.");
        continue;
      }

      throw error;
    }
  }

  stopEverything();
}

const isDirectScriptRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectScriptRun) {
  await main();
}
