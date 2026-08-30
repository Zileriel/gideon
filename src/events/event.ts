import { randomUUID } from "crypto";

export class Event {
  public id: string;
  public type: string;
  public timestamp: string;
  public data: any;

  constructor(type: string, data: any = {}) {
    this.id = randomUUID();
    this.type = type;
    this.timestamp = new Date().toISOString();
    this.data = data;
  }
}
