import { MCPServerStdio } from "@openai/agents";
import path from "node:path";
import { RESOURCES_DIR } from "../../utils/paths.js";

const POWERPOINT_MCP = path.join(RESOURCES_DIR, "mcp", "powerpoint-server.cmd");

export class Powerpoint {
  private static _server: MCPServerStdio | null = null;

  static get server(): MCPServerStdio {
    if (!this._server) {
      this._server = new MCPServerStdio({
        name: "powerpoint",
        fullCommand: POWERPOINT_MCP,
      });
    }
    return this._server;
  }

  static async connect(): Promise<void> {
    await this.server.connect();
  }

  static async close(): Promise<void> {
    if (!this._server) return;
    await this._server.close();
    this._server = null;
  }
}
