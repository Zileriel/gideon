import chalk from "chalk";
import ora, { type Ora } from "ora";
import { Activity } from "../utils/activity.js";
import { Logger } from "../utils/logger.js";

export const GIDEON_LABEL = "[Gideon] ";
export const USER_LABEL = "[You] ";
export const PROMPT_PREFIX = chalk.magenta("> ");
export const GIDEON_PREFIX = chalk.cyan(GIDEON_LABEL);
export const USER_PREFIX = chalk.green(USER_LABEL);

export class Console {
  private gideonLineOpen = false;
  private userLineOpen = false;
  private spinner: Ora | null = null;
  private unsubscribeLog: (() => void) | null = null;

  constructor() {
    Activity.subscribe((message) => {
      if (this.spinner && this.gideonLineOpen)
        this.spinner.text = `${GIDEON_PREFIX}${message}`;
    });

    this.unsubscribeLog = Logger.onLog((line) => {
      if (this.spinner) this.spinner.stopAndPersist({ text: line });
      else console.log(line);
    });
  }

  getSubAgentPrefix(label: string) {
    return chalk.blue(`[${label}]`);
  }

  dispose(): void {
    this.unsubscribeLog?.();
  }

  startGideonLine(): void {
    if (this.gideonLineOpen) return;
    this.endUserLine();
    process.stdout.write("\n");
    this.spinner = ora(`${GIDEON_PREFIX}${Activity.message}`).start();
    this.gideonLineOpen = true;
  }

  stopGideonSpinner(): void {
    if (!this.spinner) return;
    this.spinner.stop();
    this.spinner = null;
    Activity.stop();
    process.stdout.write(GIDEON_PREFIX);
  }

  endGideonLine(): void {
    if (!this.gideonLineOpen) return;
    process.stdout.write("\n");
    this.gideonLineOpen = false;
    this.stopGideonSpinner();
  }

  startUserLine(): void {
    if (this.userLineOpen) return;
    this.endGideonLine();
    process.stdout.write("\n");
    process.stdout.write(USER_PREFIX);
    this.userLineOpen = true;
  }

  endUserLine(): void {
    if (!this.userLineOpen) return;
    process.stdout.write("\n");
    this.userLineOpen = false;
  }

  write(text: string): void {
    process.stdout.write(text);
  }
  info(text: string): void {
    console.log(chalk.gray(text));
  }
  warn(text: string): void {
    console.log(chalk.yellow(text));
  }
  success(text: string): void {
    console.log(chalk.green(text));
  }
  error(text: string, err?: unknown): void {
    err !== undefined
      ? console.error(chalk.red(text), err)
      : console.error(chalk.red(text));
  }
}
