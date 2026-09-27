import { MCPServerStdio } from "@openai/agents";

export class Godot {
  private static _server?: MCPServerStdio;

  static get server(): MCPServerStdio {
    if (!this._server) {
      this._server = new MCPServerStdio({
        name: "Godot",
        command: "cmd",
        args: ["/c", "npx", "-y", "@npgamedev/godot-mcp-server"],
        env: {
          GODOT_MCP_CONFIG_VERSION: "1",
          GODOT_MCP_PROJECT_PATH:
            "C:\\Users\\MyPc\\Documents\\Godot\\Projects\\nookra",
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
