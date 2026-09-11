import { normalizeTextChunk } from "../utils/text.js";

export class Typewriter {
  queue = "";
  isTyping = false;

  private version = 0;
  private speed = 50;

  constructor(speed = 50) {
    this.speed = speed;
  }

  write(text: string) {
    this.queue += normalizeTextChunk(text);

    if (!this.isTyping) {
      this.process(this.version);
    }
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

        process.stdout.write(char);

        await new Promise((resolve) => setTimeout(resolve, this.speed));
      }
    } finally {
      this.isTyping = false;
    }
  }

  async flush() {
    while (this.isTyping || this.queue.length > 0) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }
}
