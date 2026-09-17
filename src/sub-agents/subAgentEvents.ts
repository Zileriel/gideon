import { EventEmitter } from "node:events";
import type {
  SubAgentEvent,
  SubAgentEventListener,
} from "../types/subagent.js";

export class SubAgentEvents {
  private static readonly emitter = new EventEmitter();
  private static readonly CHANNEL = "subagent";

  static {
    this.emitter.setMaxListeners(0);
  }

  static emit(event: SubAgentEvent): void {
    this.emitter.emit(this.CHANNEL, event);
  }

  static subscribe(listener: SubAgentEventListener): () => void {
    this.emitter.on(this.CHANNEL, listener);
    return () => {
      this.emitter.off(this.CHANNEL, listener);
    };
  }
}
