export class Activity {
  private static _message = "";
  private static onUpdate: ((message: string) => void) | null = null;

  static get message(): string {
    return this._message;
  }

  static start(message: string): void {
    this._message = message;
    this.onUpdate?.(this._message);
  }

  static update(message: string): void {
    this._message = message;
    this.onUpdate?.(this._message);
  }

  static stop(): void {
    this._message = "";
    this.onUpdate?.(this._message);
  }

  static subscribe(callback: (message: string) => void): () => void {
    this.onUpdate = callback;

    return () => {
      if (this.onUpdate === callback) {
        this.onUpdate = null;
      }
    };
  }
}
