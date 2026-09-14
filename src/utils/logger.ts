import chalk from "chalk";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVELS: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};
const LOG_DIR = path.join(os.homedir(), ".gideon", "logs");
const LOG_FILE = path.join(LOG_DIR, "gideon.log");

type LogSink = (line: string) => void;

export class Logger {
  private static level: LogLevel =
    (process.env.GIDEON_LOG_LEVEL as LogLevel) ?? "info";
  private static sinks: LogSink[] = [];
  private static fileStream: fs.WriteStream | null = null;

  static onLog(sink: LogSink): () => void {
    this.sinks.push(sink);
    return () => {
      this.sinks = this.sinks.filter((s) => s !== sink);
    };
  }

  static configureFileLogging(): void {
    if (this.fileStream) return;
    fs.mkdirSync(LOG_DIR, { recursive: true });
    this.fileStream = fs.createWriteStream(LOG_FILE, { flags: "a" });
  }

  static debug(scope: string, message: string, meta?: unknown) {
    this.emit("debug", scope, message, meta);
  }
  static info(scope: string, message: string, meta?: unknown) {
    this.emit("info", scope, message, meta);
  }
  static warn(scope: string, message: string, meta?: unknown) {
    this.emit("warn", scope, message, meta);
  }
  static error(scope: string, message: string, meta?: unknown) {
    this.emit("error", scope, message, meta);
  }

  private static emit(
    level: LogLevel,
    scope: string,
    message: string,
    meta?: unknown,
  ) {
    const record = {
      time: new Date().toISOString(),
      level,
      scope,
      message,
      ...(meta !== undefined ? { meta: this.serialize(meta) } : {}),
    };

    this.fileStream?.write(JSON.stringify(record) + "\n");

    if (LEVELS[level] < LEVELS[this.level]) return;

    const line = this.format(record);
    if (this.sinks.length > 0) this.sinks.forEach((sink) => sink(line));
    else
      (level === "error" || level === "warn" ? console.error : console.log)(
        line,
      );
  }

  private static serialize(meta: unknown) {
    if (meta instanceof Error)
      return { name: meta.name, message: meta.message, stack: meta.stack };
    return meta;
  }

  private static format(record: {
    time: string;
    level: LogLevel;
    scope: string;
    message: string;
  }) {
    const color = {
      debug: chalk.gray,
      info: chalk.cyan,
      warn: chalk.yellow,
      error: chalk.red,
    }[record.level];
    return `${chalk.dim(record.time.slice(11, 19))} ${color(record.level.toUpperCase().padEnd(5))} ${chalk.magenta(`[${record.scope}]`)} ${record.message}`;
  }
}
