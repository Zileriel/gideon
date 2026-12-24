import fs from "node:fs";
import path from "node:path";
import { MCPServerStreamableHttp } from "@openai/agents";
import open from "open";
import { CREDENTIALS_DIR, DATA_DIR } from "../../utils/paths.js";

/*----------------------------------------------------------------------------*/
/*                                    Types                                   */
/*----------------------------------------------------------------------------*/

type GithubToken = {
  access_token: string;
  token_type?: string;
  scope?: string;
  refresh_token?: string;
  refresh_token_expires_in?: number;
  expires_in?: number;
  obtained_at: number;
};

type GithubCredentialsFile = {
  client_id: string;
  client_secret?: string;
  scopes?: string[];
};

type DeviceCodeResponse = {
  device_code: string;
  user_code: string;
  verification_uri: string;
  expires_in: number;
  interval: number;
};

type AccessTokenResponse = {
  access_token?: string;
  token_type?: string;
  scope?: string;
  refresh_token?: string;
  refresh_token_expires_in?: number;
  expires_in?: number;
  error?: string;
  interval?: number;
};

/*----------------------------------------------------------------------------*/
/*                                   Config                                   */
/*----------------------------------------------------------------------------*/

// Scopes needed to use the Github Copilot MCP server on behalf of the user.
const DEFAULT_SCOPES = [
  "repo",
  "admin:org",
  "workflow",
  "gist",
  "notifications",
  "user",
  "delete_repo",
];

const DEVICE_CODE_URL = "https://github.com/login/device/code";
const ACCESS_TOKEN_URL = "https://github.com/login/oauth/access_token";
const USER_AGENT = "Gideon";

const CREDENTIALS_PATH = path.join(CREDENTIALS_DIR, "github.json");
const TOKEN_PATH = path.join(DATA_DIR, "github-token.json");

/*----------------------------------------------------------------------------*/
/*                                    Github                                  */
/*----------------------------------------------------------------------------*/

export class Github {
  private static token?: string;
  private static _server?: MCPServerStreamableHttp;
  private static connected = false;

  /**
   * The Github Copilot MCP server, authenticated with the current access
   * token. Falls back to a token cached on disk if `connect()` hasn't run
   * yet in this process (e.g. a previous run already completed device flow).
   */
  static get server(): MCPServerStreamableHttp {
    if (!this._server) {
      this._server = new MCPServerStreamableHttp({
        name: "Github",
        url: "https://api.githubcopilot.com/mcp",
        fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
          const token = await this.getFreshToken();

          const headers = new Headers(init?.headers);
          headers.set("Authorization", `Bearer ${token}`);

          return fetch(input, { ...init, headers });
        },
      });
    }

    return this._server;
  }

  /**
   * Connect to Github.
   *
   * First run:
   * - Starts the OAuth device flow
   * - Prints a code and opens the verification page in the browser
   * - Polls until the user authorizes, then saves the token
   *
   * Future runs:
   * - Loads the saved token
   * - Verifies it's still valid
   * - Refreshes it if possible, otherwise re-runs device flow
   */
  static async connect(): Promise<void> {
    this.token = await this.authenticate();

    if (!this.connected) {
      await this.server.connect();
      this.connected = true;
    }
  }

  /**
   * Close the MCP transport. Optional — mainly useful for a clean shutdown
   * or if you need to force a reconnect.
   */
  static async close(): Promise<void> {
    if (this._server && this.connected) {
      await this._server.close();
      this.connected = false;
    }
  }

  /*----------------------------------------------------------------------------*/
  /*                                    Auth                                    */
  /*----------------------------------------------------------------------------*/

  private static async authenticate(): Promise<string> {
    const existing = this.readToken();

    if (
      existing?.access_token &&
      (await this.verifyToken(existing.access_token))
    ) {
      return existing.access_token;
    }

    if (existing?.refresh_token) {
      try {
        const refreshed = await this.refreshToken(existing.refresh_token);
        this.saveToken(refreshed);
        return refreshed.access_token;
      } catch {}
    }

    const issued = await this.runDeviceFlow();
    this.saveToken(issued);

    return issued.access_token;
  }

  private static async getFreshToken(): Promise<string> {
    const cached = this.readToken();

    if (!cached?.access_token) {
      if (this.token) {
        return this.token;
      }

      throw new Error(
        "Github is not connected. Call Github.connect() before using Github tools.",
      );
    }

    if (this.isExpired(cached) && cached.refresh_token) {
      try {
        const refreshed = await this.refreshToken(cached.refresh_token);
        this.saveToken(refreshed);
        this.token = refreshed.access_token;
        return refreshed.access_token;
      } catch {}
    }

    this.token = cached.access_token;
    return cached.access_token;
  }

  private static isExpired(token: GithubToken): boolean {
    if (!token.expires_in) {
      return false;
    }

    const expiresAt = token.obtained_at + token.expires_in * 1000;
    const safetyMarginMs = 60_000;

    return Date.now() > expiresAt - safetyMarginMs;
  }

  private static async verifyToken(token: string): Promise<boolean> {
    try {
      const response = await fetch("https://api.github.com/user", {
        headers: {
          Authorization: `Bearer ${token}`,
          "User-Agent": USER_AGENT,
        },
      });

      return response.ok;
    } catch {
      return false;
    }
  }

  private static async runDeviceFlow(): Promise<GithubToken> {
    const { clientId, scopes } = this.readCredentials();

    const deviceResponse = await fetch(DEVICE_CODE_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": USER_AGENT,
      },
      body: JSON.stringify({ client_id: clientId, scope: scopes.join(" ") }),
    });

    if (!deviceResponse.ok) {
      throw new Error(
        `Failed to start Github device flow: ${deviceResponse.status} ${deviceResponse.statusText}`,
      );
    }

    const device = (await deviceResponse.json()) as DeviceCodeResponse;

    console.log(`\nGo to: ${device.verification_uri}`);
    console.log(`Enter code: ${device.user_code}\n`);

    try {
      await open(device.verification_uri);
    } catch {}

    return this.pollForToken(clientId, device);
  }

  private static async pollForToken(
    clientId: string,
    device: DeviceCodeResponse,
  ): Promise<GithubToken> {
    const deadline = Date.now() + device.expires_in * 1000;
    let intervalMs = Math.max(device.interval, 5) * 1000;

    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, intervalMs));

      const response = await fetch(ACCESS_TOKEN_URL, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "User-Agent": USER_AGENT,
        },
        body: JSON.stringify({
          client_id: clientId,
          device_code: device.device_code,
          grant_type: "urn:ietf:params:oauth:grant-type:device_code",
        }),
      });

      const result = (await response.json()) as AccessTokenResponse;

      if (result.access_token) {
        console.log("Github authentication successful.\n");

        return {
          access_token: result.access_token,
          token_type: result.token_type,
          scope: result.scope,
          refresh_token: result.refresh_token,
          refresh_token_expires_in: result.refresh_token_expires_in,
          expires_in: result.expires_in,
          obtained_at: Date.now(),
        };
      }

      switch (result.error) {
        case "authorization_pending":
          continue;
        case "slow_down":
          intervalMs += (result.interval ?? 5) * 1000;
          continue;
        case "expired_token":
          throw new Error(
            "Github device code expired before authorization completed.",
          );
        case "access_denied":
          throw new Error("Github authorization was denied.");
        default:
          throw new Error(
            `Github device flow failed: ${result.error ?? "unknown error"}`,
          );
      }
    }

    throw new Error(
      "Github device flow timed out before the user authorized access.",
    );
  }

  private static async refreshToken(
    refreshToken: string,
  ): Promise<GithubToken> {
    const { clientId, clientSecret } = this.readCredentials();

    const response = await fetch(ACCESS_TOKEN_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": USER_AGENT,
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      }),
    });

    const result = (await response.json()) as AccessTokenResponse;

    if (!result.access_token) {
      throw new Error(
        `Failed to refresh Github token: ${result.error ?? "unknown error"}`,
      );
    }

    return {
      access_token: result.access_token,
      token_type: result.token_type,
      scope: result.scope,
      refresh_token: result.refresh_token ?? refreshToken,
      refresh_token_expires_in: result.refresh_token_expires_in,
      expires_in: result.expires_in,
      obtained_at: Date.now(),
    };
  }

  /*----------------------------------------------------------------------------*/
  /*                              Token Management                              */
  /*----------------------------------------------------------------------------*/

  private static readToken(): GithubToken | undefined {
    if (!fs.existsSync(TOKEN_PATH)) {
      return undefined;
    }

    try {
      return JSON.parse(fs.readFileSync(TOKEN_PATH, "utf8"));
    } catch {
      return undefined;
    }
  }

  private static saveToken(token: GithubToken): void {
    fs.mkdirSync(path.dirname(TOKEN_PATH), { recursive: true });
    fs.writeFileSync(TOKEN_PATH, JSON.stringify(token, null, 2), "utf8");
  }

  /*----------------------------------------------------------------------------*/
  /*                         Credentials File Management                        */
  /*----------------------------------------------------------------------------*/

  /**
   * Read the OAuth App / Github App client id (and optional secret) used to
   * drive the device flow. Device Flow must be enabled on the app.
   */
  private static readCredentials(): {
    clientId: string;
    clientSecret?: string;
    scopes: string[];
  } {
    if (!fs.existsSync(CREDENTIALS_PATH)) {
      throw new Error(
        [
          "Github credentials file not found.",
          "",
          `Expected location: ${CREDENTIALS_PATH}`,
          "",
          "Create a Github OAuth App (or Github App) with 'Device Flow'",
          "enabled, and save its client id as:",
          "credentials/github.json",
          "",
          'Example: { "client_id": "Iv1.abc123..." }',
        ].join("\n"),
      );
    }

    let parsed: Partial<GithubCredentialsFile>;

    try {
      parsed = JSON.parse(fs.readFileSync(CREDENTIALS_PATH, "utf8"));
    } catch (error) {
      throw new Error(
        `Failed to read Github credentials: ${CREDENTIALS_PATH}`,
        {
          cause: error,
        },
      );
    }

    if (!parsed.client_id) {
      throw new Error("Invalid Github OAuth credentials: missing client_id.");
    }

    return {
      clientId: parsed.client_id,
      clientSecret: parsed.client_secret,
      scopes: parsed.scopes ?? DEFAULT_SCOPES,
    };
  }
}
