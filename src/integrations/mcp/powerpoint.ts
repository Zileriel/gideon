import { MCPServerStdio } from "@openai/agents";

export class Powerpoint {
  private static _server: MCPServerStdio | null = null;

  static get server(): MCPServerStdio {
    if (!this._server) {
      this._server = new MCPServerStdio({
        name: "powerpoint",
        command: "uvx",
        args: ["--with", "mcp<2", "powerpoint-mcp"],
        env: {
          ...process.env,
          FASTMCP_LOG_LEVEL: "ERROR",
          MCP_LOG_LEVEL: "ERROR",
          LOG_LEVEL: "ERROR",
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
    this._server = null;
  }
}
