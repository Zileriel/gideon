import { normalizeTextChunk } from "../utils/text.js";

export class Typewriter {
  queue = "";
  isTyping = false;

  private version = 0;
  private speed = 50;
  private column = 0;

  constructor(speed = 50) {
    this.speed = speed;
  }

  write(text: string) {
    // this.queue += normalizeTextChunk(text);

    // if (!this.isTyping) {
    //   this.process(this.version);
    // }

    process.stdout.write(text);
  }

  resetColumn(offset = 0) {
    this.column = offset;
  }

  cancel() {
    this.version += 1;
    this.queue = "";
    this.isTyping = false;
  }

  private async process(version: number) {
    if (this.isTyping) {
      return;
    }

    this.isTyping = true;

    try {
      while (this.version === version && this.queue.length > 0) {
        const char = this.queue.charAt(0);
        this.queue = this.queue.slice(1);

        this.writeChar(char);

        await new Promise((resolve) => setTimeout(resolve, this.speed));
      }
    } finally {
      this.isTyping = false;
    }
  }

  private writeChar(char: string) {
    if (char === "\n") {
      process.stdout.write("\n");
      this.column = 0;
      return;
    }

    const width = process.stdout.columns;

    if (width && char === " ") {
      const nextSpace = this.queue.indexOf(" ");
      const nextWord =
        nextSpace === -1 ? this.queue : this.queue.slice(0, nextSpace);

      if (nextWord.length > 0 && this.column + 1 + nextWord.length > width) {
        process.stdout.write("\n");
        this.column = 0;
        return;
      }
    }

    process.stdout.write(char);
    this.column += 1;

    if (width && this.column >= width) {
      process.stdout.write("\n");
      this.column = 0;
    }
  }

  async flush() {
    while (this.isTyping || this.queue.length > 0) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }
}
