import { MCPServerStreamableHttp } from "@openai/agents";

export class Github {
  private static token?: string;

  static get server() {
    if (!this.token) {
      throw new Error("Github is not connected");
    }

    return new MCPServerStreamableHttp({
      name: "Github",
      url: "https://api.githubcopilot.com/mcp",
      requestInit: {
        headers: {
          Authorization: `Bearer ${this.token}`,
        },
      },
    });
  }

  static async connect() {
    this.token = await this.authenticate();
  }

  static async authenticate() {
    return "";
  }
}
