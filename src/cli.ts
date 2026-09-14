import "dotenv/config";
import inquirer from "inquirer";
import chalk from "chalk";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
import { Console, PROMPT_PREFIX } from "./utils/console.js";
import { ChatMode } from "./modes/chat.js";
import { RealtimeMode } from "./modes/call.js";
import { Gideon } from "./agents/gideon.js";
import { Github } from "./integrations/mcp/github.js";
import { OpenPencil } from "./integrations/mcp/open-pencil.js";
import ora from "ora";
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

  _.-=-._.-=-._.-=-._.-=-._.-=-._.-=-._.-=-._.-=-._.-=-._.-=-._.-=-._.-=-._
.-'---      - ---     --     ---   -----   - --       ----  ----   -     ---'-.
 )                                                                           (
(                                                                             )
 )                                                                           (
(                                                                             )
 )               ██████╗ ██╗██████╗ ███████╗ ██████╗ ███╗   ██╗              (
)              ██╔════╝ ██║██╔══██╗██╔════╝██╔═══██╗████╗  ██║                )
 )             ██║  ███╗██║██║  ██║█████╗  ██║   ██║██╔██╗ ██║               (
(              ██║   ██║██║██║  ██║██╔══╝  ██║   ██║██║╚██╗██║                ) 
 )             ╚██████╔╝██║██████╔╝███████╗╚██████╔╝██║ ╚████║               (
(               ╚═════╝ ╚═╝╚═════╝ ╚══════╝ ╚═════╝ ╚═╝  ╚═══╝                )
 )                                                                           (
(                                                                             )
 )                                                                           (
(___       _       _       _       _       _       _       _       _       ___)
    (__  _) ( __ _) (__  _) (__ _ ) '-._.-' ( _ __) (_  __) (_ __ ) (_  __)
    ( _ __) (_  __) (__ __) '-._.-'         '-._.-' (__ __) (__  _) (__ _ )
    (__  _) (_ _ _) '-._.-'                         '-._.-' (_ _ _) (_  __)
    (_ ___) '-._.-'                                         '-._.-' (___ _)
    '-._.-'                                                         '-._.-'


`);

const HELP = chalk.gray(`Use ${chalk.white("ctrl + c")} to quit\n`);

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
  console.clear();
  console.log(BANNER);
  console.log(HELP);

  const connected = ora("Connecting to mcp servers...").start();
  try {
    await Github.connect();
    await OpenPencil.connect();
    connected.succeed("Connected.\n");
  } catch (e) {
    connected.fail(`One or more MCP servers are unavailable. ${e}\n`);
  }

  Gideon.startScheduler();

  const display = new Console();

  let mode: Mode | null = null;
  let exit = false;

  const stopEverything = () => {
    if (mode instanceof ChatMode) {
      mode.stop();
      mode.dispose();
    }
    if (mode instanceof RealtimeMode) mode.close();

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
        mode = new ChatMode(display);
        await runChatMode(mode);
        stopEverything();
        continue;
      }

      if (choice === "call") {
        mode = new RealtimeMode(display);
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

  await Github.server.close();
  await OpenPencil.server.close();

  process.exit(0);
}

const isDirectScriptRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectScriptRun) {
  await main();
}
