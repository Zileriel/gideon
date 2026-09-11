import chalk from "chalk";

/* -------------------------------------------------------------------------- */
/*                                  Prefixes                                  */
/* -------------------------------------------------------------------------- */

export const PROMPT_PREFIX = chalk.magenta("> ");
export const GIDEON_PREFIX = chalk.cyan("[Gideon] ");

export class Console {
  private gideonLineOpen = false;

  startGideonLine(): void {
    if (this.gideonLineOpen) return;

    process.stdout.write("\n");
    process.stdout.write(GIDEON_PREFIX);
    this.gideonLineOpen = true;
  }

  endGideonLine(): void {
    if (!this.gideonLineOpen) return;

    process.stdout.write("\n");
    this.gideonLineOpen = false;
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
    if (err !== undefined) {
      console.error(chalk.red(text), err);
    } else {
      console.error(chalk.red(text));
    }
  }
}
