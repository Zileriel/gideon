#!/usr/bin/env node
import "../utils/load-env.js";
import chalk from "chalk";
import { pathToFileURL } from "node:url";
import { setTracingDisabled } from "@openai/agents";
import { Console } from "./display.js";
import { mainMenu } from "./menu.js";
import { handleSigint } from "./state.js";
import { Gideon } from "../agents/gideon.js";
import { Github } from "../integrations/mcp/github.js";
import { Powerpoint } from "../integrations/mcp/powerpoint.js";
import { Logger } from "../utils/logger.js";
import ora from "ora";
import { Figma } from "../integrations/mcp/figma.js";
import { Coder } from "../agents/coder.js";
import { Designer } from "../agents/designer.js";
import { Godot } from "../integrations/mcp/godot.js";

setTracingDisabled(true);
Logger.configureFileLogging();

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
const HELP = chalk.gray(`Use ${chalk.white("ctrl + c")} to go back / exit\n`);

export async function main() {
  console.clear();
  console.log(BANNER);
  console.log(HELP);

  const servers = [
    { name: "GitHub", connect: () => Github.connect(), server: Github.server },
    { name: "Figma", connect: () => Figma.connect(), server: Figma.server },
    {
      name: "PowerPoint",
      connect: () => Powerpoint.connect(),
      server: Powerpoint.server,
    },
    {
      name: "Godot",
      connect: () => Godot.connect(),
      server: Godot.server,
    },
  ];

  const spinner = ora("Connecting to MCP servers...").start();
  const connected: string[] = [];
  const failed: string[] = [];

  for (const server of servers) {
    spinner.text = `Connecting to ${server.name}...`;
    try {
      await server.connect();
      connected.push(server.name);
    } catch (error) {
      failed.push(server.name);
      Logger.error("mcp", `Failed to connect to ${server.name}`, error);
    }
  }

  failed.length === 0
    ? spinner.succeed(`Connected to all MCP servers: ${connected.join(", ")}\n`)
    : spinner.warn(
        `Connected: ${connected.join(", ") || "none"} (failed: ${failed.join(", ")})\n`,
      );

  const failedServers = servers
    .filter((s) => failed.includes(s.name))
    .map((s) => s.server);

  if (failedServers.length > 0) {
    for (const agent of [Gideon.agent, Gideon.realtime, Coder, Designer]) {
      agent.mcpServers = (agent.mcpServers ?? []).filter(
        (s) => !failedServers.includes(s as any),
      );
    }
  }

  Gideon.startScheduler();

  const display = new Console();

  process.on("SIGINT", () => {
    if (handleSigint()) return;
    console.log(chalk.yellow("\nExiting Gideon."));
    void shutdown().then(() => process.exit(0));
  });

  await mainMenu(display);

  display.dispose();
  await shutdown();
  process.exit(0);
}

async function shutdown() {
  await Github.close().catch(() => {});
  await Figma.close().catch(() => {});
  await Powerpoint.close().catch(() => {});
  await Godot.close().catch(() => {});
}

const isDirectScriptRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectScriptRun) {
  await main();
}
