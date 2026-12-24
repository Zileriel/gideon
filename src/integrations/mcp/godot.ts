import { MCPServerStdio } from "@openai/agents";
import path from "node:path";
import { PACKAGE_ROOT } from "../../utils/paths.js";

const GODOT_MCP = path.join(PACKAGE_ROOT, "resources/mcp/godot-server.cmd");

export class Godot {
  private static _server?: MCPServerStdio;

  static get server(): MCPServerStdio {
    if (!this._server) {
      this._server = new MCPServerStdio({
        name: "Godot",
        fullCommand: `"${GODOT_MCP}"`,
        env: {
          GODOT_MCP_CONFIG_VERSION: "1",
          GODOT_MCP_PROJECT_PATH:
            process.env.GIDEON_GODOT_PROJECT_PATH ?? process.cwd(),
        },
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
    this._server = undefined;
  }
}
