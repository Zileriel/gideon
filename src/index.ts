import inquirer from "inquirer";
import chalk from "chalk";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
import { Typewriter } from "./integrations/typewritter.js";
import { Console, PROMPT_PREFIX } from "./utils/console.js";
import { ChatMode } from "./modes/chat.js";
import { RealtimeMode } from "./modes/realtime.js";
export { normalizeTextChunk } from "./utils/text.js";

/* -------------------------------------------------------------------------- */
/*                                   Banner                                   */
/* -------------------------------------------------------------------------- */

type Mode = ChatMode | RealtimeMode;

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
  return new Promise((resolve) => {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });

    rl.question(PROMPT_PREFIX, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

async function chooseMode(
  currentKind: Mode["kind"],
): Promise<Mode["kind"] | null> {
  const { setting } = await inquirer.prompt([
    {
      type: "select",
      name: "setting",
      message: "Settings",
      choices: [
        { name: "Mode", value: "mode" },
        { name: "Back", value: "back" },
      ],
    },
  ]);

  if (setting === "back") return null;

  const { mode } = await inquirer.prompt([
    {
      type: "select",
      name: "mode",
      message: "Select mode",
      choices: [
        { name: "Chat", value: "chat" },
        { name: "Realtime", value: "realtime" },
      ],
    },
  ]);

  return mode === currentKind ? null : mode;
}

async function switchMode(
  current: Mode,
  kind: Mode["kind"],
  typewriter: Typewriter,
  display: Console,
): Promise<Mode> {
  if (current instanceof RealtimeMode) {
    if (current.hasActiveCall) {
      await current.endCall();
    }
    current.close();
  }

  if (kind === "realtime") {
    const realtime = new RealtimeMode(typewriter, display);
    await realtime.connect();
    await realtime.startCall();
    return realtime;
  }

  return new ChatMode(typewriter, display);
}

function isPromptAbort(error: any): boolean {
  return (
    error?.name === "ExitPromptError" ||
    error?.code === "ERR_EOF" ||
    error?.message?.includes("SIGINT")
  );
}

/* -------------------------------------------------------------------------- */
/*                                    Main                                    */
/* -------------------------------------------------------------------------- */

export async function main() {
  console.log(BANNER);
  console.log(HELP);

  const typewriter = new Typewriter(50);
  const display = new Console();

  let mode: Mode = new ChatMode(typewriter, display);
  let exit = false;

  const stopEverything = () => {
    if (mode instanceof ChatMode) mode.stop();
    if (mode instanceof RealtimeMode) mode.close();
    typewriter.cancel();
  };

  process.on("SIGINT", () => {
    stopEverything();
    display.warn("\nInterrupted. Exiting cleanly...");
    exit = true;
  });

  while (!exit) {
    try {
      if (mode instanceof RealtimeMode) {
        await new Promise((resolve) => setTimeout(resolve, 50));
        continue;
      }

      const prompt = await readPrompt();
      const input = prompt.trim().toLowerCase();

      if (input === "exit") {
        stopEverything();
        exit = true;
        continue;
      }

      if (input === "settings") {
        const chosenKind = await chooseMode(mode.kind);

        if (chosenKind) {
          mode = await switchMode(mode, chosenKind, typewriter, display);
          display.success(`Switched to ${chosenKind} mode.`);
        }

        continue;
      }

      if (mode instanceof ChatMode) {
        await mode.send(prompt);
        continue;
      }
    } catch (error: any) {
      if (isPromptAbort(error)) {
        display.warn("\nInterrupted. Exiting cleanly...");
        break;
      }

      throw error;
    }
  }

  if (mode instanceof RealtimeMode) mode.close();
}

const isDirectScriptRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectScriptRun) {
  await main();
}
