import { MCPServerStdio } from "@openai/agents";
import fs from "node:fs";
import path from "node:path";

const CREDENTIALS_PATH = path.resolve(process.cwd(), "credentials/figma.json");

const FIGMA_MCP = path.resolve(process.cwd(), "resources/mcp/figma-server.cmd");

export class Figma {
  private static _server?: MCPServerStdio;
  static _accessToken: string;

  static get server(): MCPServerStdio {
    if (!this._server) {
      const token = JSON.parse(
        fs.readFileSync(CREDENTIALS_PATH, "utf8"),
      ).accessToken;

      if (!token) {
        throw new Error("Figma 'accessToken' is not configured.");
      }

      this._server = new MCPServerStdio({
        name: "Figma",
        fullCommand: FIGMA_MCP,
        env: {
          FIGMA_ACCESS_TOKEN: token,
          ENABLE_MCP_APPS: "true",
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
