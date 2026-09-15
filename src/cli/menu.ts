import inquirer from "inquirer";
import { Gideon } from "../agents/gideon.js";
import { Console } from "./display.js";
import { runChat } from "./chatMode.js";
import { runCall } from "./callMode.js";

const BACK = "__back__";
const NEW = "__new__";

export async function mainMenu(display: Console): Promise<void> {
  while (true) {
    const { choice } = await inquirer.prompt([
      {
        type: "select",
        name: "choice",
        message: "Gideon",
        choices: [
          { name: "Chat", value: "chat" },
          { name: "Call", value: "call" },
          { name: "Sessions", value: "sessions" },
          { name: "Options", value: "options" },
          { name: "Exit", value: "exit" },
        ],
      },
    ]);

    if (choice === "exit") return;
    if (choice === "chat") await runChat(display);
    if (choice === "call") await runCall(display);
    if (choice === "sessions") await sessionsMenu(display);
    if (choice === "options") await optionsMenu(display);
  }
}

async function sessionsMenu(display: Console): Promise<void> {
  while (true) {
    const sessions = Gideon.listSessions({ limit: 20 });

    const { choice } = await inquirer.prompt([
      {
        type: "select",
        name: "choice",
        message: "Sessions",
        choices: [
          { name: "New", value: NEW },
          ...sessions.map((s) => ({
            name:
              s.title ??
              `(untitled) ${s.id.slice(0, 8)} — ${s.itemCount} items`,
            value: s.id,
          })),
          { name: "Back", value: BACK },
        ],
      },
    ]);

    if (choice === BACK) return;

    const session =
      choice === NEW ? Gideon.createSession() : Gideon.resumeSession(choice);
    await runChat(display, session);
  }
}

async function optionsMenu(display: Console): Promise<void> {
  while (true) {
    const { choice } = await inquirer.prompt([
      {
        type: "select",
        name: "choice",
        message: "Options",
        choices: [
          { name: "Memories", value: "memories" },
          { name: "Back", value: BACK },
        ],
      },
    ]);

    if (choice === BACK) return;
    if (choice === "memories") await memoriesMenu(display);
  }
}

async function memoriesMenu(display: Console): Promise<void> {
  while (true) {
    const memories = Gideon.listMemories({ limit: 50 });

    const { choice } = await inquirer.prompt([
      {
        type: "select",
        name: "choice",
        message: "Memories",
        choices: [
          ...memories.map((m) => ({ name: m.summary, value: m.id })),
          { name: "Back", value: BACK },
        ],
      },
    ]);

    if (choice === BACK) return;
    await memoryDetailMenu(display, choice);
  }
}

async function memoryDetailMenu(
  display: Console,
  memoryId: string,
): Promise<void> {
  while (true) {
    const memory = Gideon.getMemory(memoryId);
    if (!memory) return;

    const { choice } = await inquirer.prompt([
      {
        type: "select",
        name: "choice",
        message: memory.summary,
        choices: [
          { name: "Edit", value: "edit" },
          { name: "Remove", value: "remove" },
          { name: "Back", value: BACK },
        ],
      },
    ]);

    if (choice === BACK) return;

    if (choice === "remove") {
      Gideon.deleteMemory(memoryId);
      display.success(`Removed memory "${memory.summary}".`);
      return;
    }

    if (choice === "edit") {
      const { summary, content } = await inquirer.prompt([
        {
          type: "input",
          name: "summary",
          message: "Summary",
          default: memory.summary,
        },
        {
          type: "editor",
          name: "content",
          message: "Content",
          default: memory.content,
        },
      ]);

      Gideon.updateMemory(memoryId, { summary, content });
      display.success("Memory updated.");
      return;
    }
  }
}
