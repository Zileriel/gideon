import { MCPServerStdio } from "@openai/agents";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const LOG_DIR = path.join(os.homedir(), ".gideon", "logs");
const STDERR_LOG = path.join(LOG_DIR, "powerpoint-mcp.log");

export class Powerpoint {
  private static _server: MCPServerStdio | null = null;

  static get server(): MCPServerStdio {
    if (!this._server) {
      fs.mkdirSync(LOG_DIR, { recursive: true });

      const redirect =
        process.platform === "win32"
          ? `uvx --with mcp<2 powerpoint-mcp 2>> "${STDERR_LOG}"`
          : `uvx --with 'mcp<2' powerpoint-mcp 2>> '${STDERR_LOG}'`;

      this._server = new MCPServerStdio({
        name: "powerpoint",
        command: process.platform === "win32" ? "cmd" : "sh",
        args:
          process.platform === "win32" ? ["/c", redirect] : ["-c", redirect],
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
