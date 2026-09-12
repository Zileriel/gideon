import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { URL } from "node:url";
import { google } from "googleapis";
import type { OAuth2Client } from "google-auth-library";
import open from "open";

type OAuthCredentials = {
  access_token?: string | null;
  refresh_token?: string | null;
  scope?: string;
  token_type?: string | null;
  expiry_date?: number | null;
};

type GmailAuth = OAuth2Client;

/*----------------------------------------------------------------------------*/
/*                                   Config                                   */
/*----------------------------------------------------------------------------*/

const SCOPES = [
  // Identity
  "openid",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",

  // Full Gmail access
  "https://mail.google.com/",
];

const CREDENTIALS_PATH = path.resolve(process.cwd(), "credentials/gmail.json");

const TOKEN_PATH = path.resolve(process.cwd(), "data/gmail-token.json");

/*----------------------------------------------------------------------------*/
/*                                    Gmail                                   */
/*----------------------------------------------------------------------------*/

export class Gmail {
  private auth?: GmailAuth;

  /**
   * Connect to Gmail.
   *
   * First run:
   * - Opens browser
   * - User logs into Google
   * - User approves access
   * - Token is saved automatically
   *
   * Future runs:
   * - Loads saved token
   * - Automatically refreshes authentication when possible
   */
  async connect(): Promise<GmailAuth> {
    if (this.auth) {
      return this.auth;
    }

    // Make sure Google credentials exist
    if (!fs.existsSync(CREDENTIALS_PATH)) {
      throw new Error(
        [
          "Gmail credentials file not found.",
          "",
          `Expected location: ${CREDENTIALS_PATH}`,
          "",
          "Download your OAuth Desktop App credentials JSON",
          "from Google Cloud Console and save it as:",
          "credentials/gmail.json",
        ].join("\n"),
      );
    }

    // Load existing token
    if (fs.existsSync(TOKEN_PATH)) {
      const auth = await this.loadSavedToken();

      this.auth = auth;

      return auth;
    }

    // First-time authentication
    const auth = await this.authenticate();

    this.auth = auth;

    return auth;
  }

  /**
   * Load the previously saved OAuth token.
   */
  private async loadSavedToken(): Promise<GmailAuth> {
    const token = this.readToken();

    const credentials = this.readCredentials();

    const config = this.getOAuthConfig(credentials);

    const auth = new google.auth.OAuth2(
      config.clientId,
      config.clientSecret,
      config.redirectUri,
    );

    auth.setCredentials(token);

    // Save refreshed tokens automatically
    this.setupTokenSaving(auth);

    return auth;
  }

  /**
   * Run the first-time Google OAuth flow.
   *
   * This automatically:
   * - Opens the browser
   * - Starts a temporary local OAuth server
   * - Receives the authorization callback
   * - Returns an authenticated OAuth client
   */
  private async authenticate(): Promise<GmailAuth> {
    console.log("\nGmail authentication required.");

    console.log("Opening your browser for Google authentication...\n");

    const credentials = this.readCredentials();
    const config = this.getOAuthConfig(credentials);

    if (!config.clientId || !config.clientSecret) {
      throw new Error("Invalid Gmail OAuth credentials.");
    }

    const redirectUri =
      config.redirectUri ?? "http://localhost:3000/oauth2callback";

    const auth = new google.auth.OAuth2(
      config.clientId,
      config.clientSecret,
      redirectUri,
    );

    const authUrl = auth.generateAuthUrl({
      access_type: "offline",
      scope: SCOPES,
      prompt: "consent",
    });

    const promise = new Promise<GmailAuth>((resolve, reject) => {
      const server = http.createServer(async (req, res) => {
        try {
          const requestUrl = new URL(req.url ?? "/", "http://localhost:3000");

          const callbackPath = new URL(redirectUri).pathname;

          if (requestUrl.pathname !== callbackPath) {
            res.writeHead(404);
            res.end("Invalid callback URL");
            return;
          }

          const error = requestUrl.searchParams.get("error");

          if (error) {
            res.writeHead(400);
            res.end("Authorization rejected.");

            reject(new Error(error));
            return;
          }

          const code = requestUrl.searchParams.get("code");

          if (!code) {
            res.writeHead(400);
            res.end("No authentication code provided.");
            reject(new Error("Cannot read authentication code."));
            return;
          }

          const { tokens } = await auth.getToken({
            code,
            redirect_uri: redirectUri,
          });

          auth.setCredentials(tokens);
          this.saveToken(tokens);
          this.setupTokenSaving(auth);

          res.writeHead(200, {
            "Content-Type": "text/html",
          });

          res.end(`
            <h1>Authentication successful!</h1>
            <p>You can close this window and return to Gideon.</p>
          `);

          resolve(auth);
        } catch (error) {
          console.error("OAuth callback error:", error);

          res.writeHead(500);
          res.end("Authentication failed.");

          reject(error);
        } finally {
          server.close();
        }
      });

      server.on("error", reject);

      server.listen(3000, async () => {
        console.log("\nOpening browser for authentication...\n");

        await open(authUrl);
      });
    });

    const oauth = await promise;

    this.saveToken(oauth.credentials);
    this.setupTokenSaving(oauth);

    console.log("Gmail authentification successfull.");

    return oauth;
  }

  /**
   * Get the Gmail API client.
   */
  async getClient() {
    const auth = await this.connect();

    return google.gmail({
      version: "v1",
      auth: auth as any,
    } as any);
  }

  /*----------------------------------------------------------------------------*/
  /*                              Token Management                              */
  /*----------------------------------------------------------------------------*/

  /**
   * Read the saved OAuth token.
   */
  private readToken(): OAuthCredentials {
    const content = fs.readFileSync(TOKEN_PATH, "utf8");

    return JSON.parse(content);
  }

  /**
   * Save OAuth credentials.
   */
  private saveToken(credentials: OAuthCredentials): void {
    fs.mkdirSync(path.dirname(TOKEN_PATH), { recursive: true });

    fs.writeFileSync(TOKEN_PATH, JSON.stringify(credentials, null, 2), "utf8");
  }

  /**
   * Listen for refreshed OAuth tokens and save them.
   */
  private setupTokenSaving(auth: GmailAuth): void {
    auth.on("tokens", (tokens: OAuthCredentials) => {
      const currentToken = fs.existsSync(TOKEN_PATH) ? this.readToken() : {};

      const updatedToken = {
        ...currentToken,
        ...tokens,
      };

      this.saveToken(updatedToken);
    });
  }

  /*----------------------------------------------------------------------------*/
  /*                         Credentials File Management                         */
  /*----------------------------------------------------------------------------*/

  /**
   * Read Google's downloaded OAuth credentials JSON.
   */
  private readCredentials(): GoogleCredentialsFile {
    try {
      const content = fs.readFileSync(CREDENTIALS_PATH, "utf8");

      return JSON.parse(content);
    } catch (error) {
      throw new Error(`Failed to read Gmail credentials: ${CREDENTIALS_PATH}`, {
        cause: error,
      });
    }
  }

  /**
   * Extract OAuth configuration.
   *
   * Google credentials files can contain either:
   * - installed
   * - web
   */
  private getOAuthConfig(credentials: GoogleCredentialsFile): OAuthConfig {
    const config = credentials.installed ?? credentials.web;

    if (!config) {
      throw new Error("Invalid Gmail OAuth credentials file.");
    }

    if (!config.client_id || !config.client_secret) {
      throw new Error("Invalid Gmail OAuth credentials.");
    }

    const redirectUri = this.getRedirectUri(config.redirect_uris);

    return {
      clientId: config.client_id,
      clientSecret: config.client_secret,
      redirectUri,
    };
  }

  /**
   * Pick a localhost redirect URI that matches the callback server that
   * this integration actually starts. Google desktop credentials often store
   * only a bare localhost URI such as http://localhost, which sends the
   * browser to port 80 and causes the consent redirect to fail. Normalize
   * that shape to the callback route that the app registers.
   */
  private getRedirectUri(redirectUris?: string[]): string {
    const fallback = "http://localhost:3000/oauth2callback";

    if (!redirectUris || redirectUris.length === 0) {
      return fallback;
    }

    const explicitCallback = redirectUris.find((candidate) => {
      try {
        const parsed = new URL(candidate);
        return (
          (parsed.hostname === "localhost" ||
            parsed.hostname === "127.0.0.1") &&
          parsed.pathname === "/oauth2callback"
        );
      } catch {
        return false;
      }
    });

    if (explicitCallback) {
      return explicitCallback;
    }

    const localhost3000 = redirectUris.find((candidate) => {
      try {
        const parsed = new URL(candidate);
        return (
          (parsed.hostname === "localhost" ||
            parsed.hostname === "127.0.0.1") &&
          parsed.port === "3000"
        );
      } catch {
        return false;
      }
    });

    if (localhost3000) {
      return localhost3000;
    }

    const localhostRoot = redirectUris.find((candidate) => {
      try {
        const parsed = new URL(candidate);
        return (
          parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1"
        );
      } catch {
        return false;
      }
    });

    if (localhostRoot) {
      return fallback;
    }

    return redirectUris[0] ?? fallback;
  }

  /*----------------------------------------------------------------------------*/
  /*                                  Tools                                     */
  /*----------------------------------------------------------------------------*/

  /**
   * Search Gmail messages.
   *
   * Example:
   * gmail.searchEmails("from:github.com newer_than:7d");
   */
  async searchEmails(query: string, maxResults = 10) {
    const gmail = await this.getClient();

    const response = await gmail.users.messages.list({
      userId: "me",
      q: query,
      maxResults,
    });

    return response.data.messages ?? [];
  }

  /**
   * List messages from the user's Gmail mailbox.
   */
  async listEmails(query = "", maxResults = 10) {
    return this.searchEmails(query, maxResults);
  }

  /**
   * Get a Gmail message.
   */
  async getEmail(messageId: string) {
    const gmail = await this.getClient();

    const response = await gmail.users.messages.get({
      userId: "me",
      id: messageId,
      format: "full",
    });

    return response.data;
  }

  /**
   * Get the user's unread emails.
   */
  async getUnreadEmails(maxResults = 10) {
    return this.searchEmails("is:unread", maxResults);
  }

  /**
   * Get a Gmail thread.
   */
  async getThread(threadId: string) {
    const gmail = await this.getClient();

    const response = await gmail.users.threads.get({
      userId: "me",
      id: threadId,
      format: "full",
    });

    return response.data;
  }

  /**
   * List threads in the user's mailbox.
   */
  async listThreads(query = "", maxResults = 10) {
    const gmail = await this.getClient();

    const response = await gmail.users.threads.list({
      userId: "me",
      q: query,
      maxResults,
    });

    return response.data.threads ?? [];
  }

  /**
   * Get Gmail labels.
   */
  async getLabels() {
    return this.listLabels();
  }

  /**
   * List Gmail labels.
   */
  async listLabels() {
    const gmail = await this.getClient();

    const response = await gmail.users.labels.list({
      userId: "me",
    });

    return response.data.labels ?? [];
  }

  /**
   * Get a Gmail label by id.
   */
  async getLabel(labelId: string) {
    const gmail = await this.getClient();

    const response = await gmail.users.labels.get({
      userId: "me",
      id: labelId,
    });

    return response.data;
  }

  /**
   * Create a Gmail label.
   */
  async createLabel({
    name,
    color,
    messageListVisibility,
    labelListVisibility,
  }: {
    name: string;
    color?: { textColor?: string; backgroundColor?: string };
    messageListVisibility?: string;
    labelListVisibility?: string;
  }) {
    const gmail = await this.getClient();

    const response = await gmail.users.labels.create({
      userId: "me",
      requestBody: {
        name,
        color,
        messageListVisibility,
        labelListVisibility,
      } as any,
    });

    return response.data;
  }

  /**
   * Update an existing Gmail label.
   */
  async updateLabel(labelId: string, patch: Record<string, any>) {
    const gmail = await this.getClient();

    const response = await gmail.users.labels.update({
      userId: "me",
      id: labelId,
      requestBody: patch as any,
    });

    return response.data;
  }

  /**
   * Delete a Gmail label.
   */
  async deleteLabel(labelId: string) {
    const gmail = await this.getClient();

    const response = await gmail.users.labels.delete({
      userId: "me",
      id: labelId,
    });

    return response.data;
  }

  /**
   * Send an email.
   */
  async sendEmail({
    to,
    subject,
    body,
    cc,
    bcc,
  }: {
    to: string;
    subject: string;
    body: string;
    cc?: string;
    bcc?: string;
  }) {
    const gmail = await this.getClient();

    const email = this.buildRawEmail({
      to,
      subject,
      body,
      cc,
      bcc,
    });

    const encodedEmail = this.encodeMessage(email);

    const response = await gmail.users.messages.send({
      userId: "me",
      requestBody: {
        raw: encodedEmail,
      },
    });

    return response.data;
  }

  /**
   * Reply to an existing message.
   */
  async replyToEmail({
    messageId,
    body,
    to,
    subject,
  }: {
    messageId: string;
    body: string;
    to?: string;
    subject?: string;
  }) {
    const gmail = await this.getClient();

    const original = await this.getEmail(messageId);
    const headers = this.payloadHeaders(original.payload);
    const from = this.getHeader(headers, "From") ?? "";
    const replyTo = to ?? from;
    const msgSubject = subject ?? this.getHeader(headers, "Subject") ?? "Re: ";

    const replySubject = msgSubject.startsWith("Re:")
      ? msgSubject
      : `Re: ${msgSubject}`;

    const msgReferences = this.getHeader(headers, "References") ?? "";
    const inReplyTo = this.getHeader(headers, "Message-ID") ?? "";

    const email = this.buildRawEmail({
      to: replyTo,
      subject: replySubject,
      body,
      inReplyTo,
      references: msgReferences,
    });

    const encodedEmail = this.encodeMessage(email);

    const response = await gmail.users.messages.send({
      userId: "me",
      requestBody: {
        raw: encodedEmail,
      },
    });

    return response.data;
  }

  /**
   * Forward an existing email.
   */
  async forwardEmail({
    messageId,
    to,
    body,
  }: {
    messageId: string;
    to: string;
    body?: string;
  }) {
    const gmail = await this.getClient();

    const original = await this.getEmail(messageId);
    const headers = this.payloadHeaders(original.payload);
    const originalSubject = this.getHeader(headers, "Subject") ?? "Fwd: ";

    const forwardBody = body
      ? `${body}\n\n---------- Forwarded message ----------\n${this.renderMessage(original)}`
      : this.renderMessage(original);

    const email = this.buildRawEmail({
      to,
      subject: originalSubject.startsWith("Fwd:")
        ? originalSubject
        : `Fwd: ${originalSubject}`,
      body: forwardBody,
    });

    const encodedEmail = this.encodeMessage(email);

    const response = await gmail.users.messages.send({
      userId: "me",
      requestBody: {
        raw: encodedEmail,
      },
    });

    return response.data;
  }

  /**
   * Create an email draft.
   */
  async createDraft({
    to,
    subject,
    body,
    cc,
    bcc,
  }: {
    to: string;
    subject: string;
    body: string;
    cc?: string;
    bcc?: string;
  }) {
    const gmail = await this.getClient();

    const email = this.buildRawEmail({ to, subject, body, cc, bcc });

    const encodedEmail = this.encodeMessage(email);

    const response = await gmail.users.drafts.create({
      userId: "me",
      requestBody: {
        message: {
          raw: encodedEmail,
        },
      },
    });

    return response.data;
  }

  /**
   * Get a draft by draft id.
   */
  async getDraft(draftId: string) {
    const gmail = await this.getClient();

    const response = await gmail.users.drafts.get({
      userId: "me",
      id: draftId,
      format: "full",
    });

    return response.data;
  }

  /**
   * List drafts.
   */
  async listDrafts(maxResults = 10) {
    const gmail = await this.getClient();

    const response = await gmail.users.drafts.list({
      userId: "me",
      maxResults,
    });

    return response.data.drafts ?? [];
  }

  /**
   * Update an existing draft.
   */
  async updateDraft({
    draftId,
    to,
    subject,
    body,
    cc,
    bcc,
  }: {
    draftId: string;
    to: string;
    subject: string;
    body: string;
    cc?: string;
    bcc?: string;
  }) {
    const gmail = await this.getClient();

    const email = this.buildRawEmail({ to, subject, body, cc, bcc });
    const encodedEmail = this.encodeMessage(email);

    const response = await gmail.users.drafts.update({
      userId: "me",
      id: draftId,
      requestBody: {
        id: draftId,
        message: {
          raw: encodedEmail,
        },
      },
    });

    return response.data;
  }

  /**
   * Delete a draft.
   */
  async deleteDraft(draftId: string) {
    const gmail = await this.getClient();

    const response = await gmail.users.drafts.delete({
      userId: "me",
      id: draftId,
    });

    return response.data;
  }

  /**
   * Send a draft via Gmail.
   */
  async sendDraft(draftId: string) {
    const gmail = await this.getClient();

    const response = await gmail.users.drafts.send({
      userId: "me",
      requestBody: {
        id: draftId,
      } as any,
    });

    return response.data;
  }

  /**
   * Archive an email message.
   */
  async archiveEmail(messageId: string) {
    return this.modifyEmailLabels(messageId, [], ["INBOX"]);
  }

  /**
   * Mark an email read.
   */
  async markEmailRead(messageId: string) {
    return this.modifyEmailLabels(messageId, [], ["UNREAD"]);
  }

  /**
   * Mark an email unread.
   */
  async markEmailUnread(messageId: string) {
    return this.modifyEmailLabels(messageId, ["UNREAD"], []);
  }

  /**
   * Star an email.
   */
  async starEmail(messageId: string) {
    return this.modifyEmailLabels(messageId, ["STARRED"], []);
  }

  /**
   * Unstar an email.
   */
  async unstarEmail(messageId: string) {
    return this.modifyEmailLabels(messageId, [], ["STARRED"]);
  }

  /**
   * Mark an email important.
   */
  async markEmailImportant(messageId: string) {
    return this.modifyEmailLabels(messageId, ["IMPORTANT"], []);
  }

  /**
   * Remove important flag from an email.
   */
  async markEmailNotImportant(messageId: string) {
    return this.modifyEmailLabels(messageId, [], ["IMPORTANT"]);
  }

  /**
   * Trash an email.
   */
  async trashEmail(messageId: string) {
    const gmail = await this.getClient();

    const response = await gmail.users.messages.trash({
      userId: "me",
      id: messageId,
    });

    return response.data;
  }

  /**
   * Restore a trashed message from trash.
   */
  async restoreEmail(messageId: string) {
    const gmail = await this.getClient();

    const response = await gmail.users.messages.untrash({
      userId: "me",
      id: messageId,
    });

    return response.data;
  }

  /**
   * Permanently delete an email.
   */
  async deleteEmail(messageId: string) {
    const gmail = await this.getClient();

    const response = await gmail.users.messages.delete({
      userId: "me",
      id: messageId,
    });

    return response.data;
  }

  /**
   * Modify labels on a message.
   */
  async modifyEmailLabels(
    messageId: string,
    addLabelIds: string[] = [],
    removeLabelIds: string[] = [],
  ) {
    const gmail = await this.getClient();

    const response = await gmail.users.messages.modify({
      userId: "me",
      id: messageId,
      requestBody: {
        addLabelIds,
        removeLabelIds,
      },
    });

    return response.data;
  }

  /**
   * Archive a thread.
   */
  async archiveThread(threadId: string) {
    return this.modifyThreadLabels(threadId, [], ["INBOX"]);
  }

  /**
   * Trash a thread.
   */
  async trashThread(threadId: string) {
    const gmail = await this.getClient();

    const response = await gmail.users.threads.trash({
      userId: "me",
      id: threadId,
    });

    return response.data;
  }

  /**
   * Restore a thread from trash.
   */
  async restoreThread(threadId: string) {
    const gmail = await this.getClient();

    const response = await gmail.users.threads.untrash({
      userId: "me",
      id: threadId,
    });

    return response.data;
  }

  /**
   * Delete a thread permanently.
   */
  async deleteThread(threadId: string) {
    const gmail = await this.getClient();

    const response = await gmail.users.threads.delete({
      userId: "me",
      id: threadId,
    });

    return response.data;
  }

  /**
   * Modify labels on a thread.
   */
  async modifyThreadLabels(
    threadId: string,
    addLabelIds: string[] = [],
    removeLabelIds: string[] = [],
  ) {
    const gmail = await this.getClient();

    const response = await gmail.users.threads.modify({
      userId: "me",
      id: threadId,
      requestBody: {
        addLabelIds,
        removeLabelIds,
      },
    });

    return response.data;
  }

  /**
   * List Gmail filters.
   */
  async listFilters() {
    const gmail = await this.getClient();

    const response = await gmail.users.settings.filters.list({
      userId: "me",
    });

    return response.data.filter ?? [];
  }

  /**
   * Get a Gmail filter.
   */
  async getFilter(filterId: string) {
    const gmail = await this.getClient();

    const response = await gmail.users.settings.filters.get({
      userId: "me",
      id: filterId,
    });

    return response.data;
  }

  /**
   * Create a Gmail filter.
   */
  async createFilter({
    criteria,
    action,
  }: {
    criteria: Record<string, any>;
    action: Record<string, any>;
  }) {
    const gmail = await this.getClient();

    const response = await gmail.users.settings.filters.create({
      userId: "me",
      requestBody: {
        criteria,
        action,
      },
    });

    return response.data;
  }

  /**
   * Delete a Gmail filter.
   */
  async deleteFilter(filterId: string) {
    const gmail = await this.getClient();

    const response = await gmail.users.settings.filters.delete({
      userId: "me",
      id: filterId,
    });

    return response.data;
  }

  /**
   * List attachments for a given email message.
   */
  async listAttachments(messageId: string) {
    const message = await this.getEmail(messageId);

    const parts = this.collectAttachmentParts(message.payload);

    return parts;
  }

  /**
   * Get a single attachment from a message.
   */
  async getAttachment(messageId: string, attachmentId: string) {
    const gmail = await this.getClient();

    const response = await gmail.users.messages.attachments.get({
      userId: "me",
      messageId,
      id: attachmentId,
    });

    return response.data;
  }

  /**
   * Get the authenticated Gmail profile.
   */
  async getGmailProfile() {
    const gmail = await this.getClient();

    const response = await gmail.users.getProfile({
      userId: "me",
    });

    return response.data;
  }

  /* -------------------------------------------------------------------------- */
  /*                                  Helpers                                   */
  /* -------------------------------------------------------------------------- */

  private buildRawEmail({
    to,
    subject,
    body,
    cc,
    bcc,
    inReplyTo,
    references,
  }: {
    to: string;
    subject: string;
    body: string;
    cc?: string;
    bcc?: string;
    inReplyTo?: string;
    references?: string;
  }) {
    const lines = [`To: ${to}`, `Subject: ${subject}`];

    if (cc) lines.push(`Cc: ${cc}`);
    if (bcc) lines.push(`Bcc: ${bcc}`);
    if (inReplyTo) lines.push(`In-Reply-To: ${inReplyTo}`);
    if (references) lines.push(`References: ${references}`);

    lines.push("Content-Type: text/plain; charset=utf-8", "");
    lines.push(body);

    return lines.join("\r\n");
  }

  private encodeMessage(email: string) {
    return Buffer.from(email)
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  }

  private payloadHeaders(payload: any) {
    return payload?.headers ?? [];
  }

  private getHeader(
    headers: Array<{ name?: string; value?: string }>,
    name: string,
  ) {
    const row = headers.find(
      (entry) => String(entry.name ?? "").toLowerCase() === name.toLowerCase(),
    );

    return row?.value ?? undefined;
  }

  private renderMessage(message: any) {
    const headers = this.payloadHeaders(message.payload);
    const from = this.getHeader(headers, "From") ?? "";
    const to = this.getHeader(headers, "To") ?? "";
    const subject = this.getHeader(headers, "Subject") ?? "";
    const body = this.messageBody(message.payload);

    return [`From: ${from}`, `To: ${to}`, `Subject: ${subject}`, "", body].join(
      "\r\n",
    );
  }

  private messageBody(payload: any) {
    const parts = payload?.parts ?? [];

    const text = parts.length
      ? parts
          .filter((part: any) => part.mimeType === "text/plain")
          .map((part: any) => this.decodeMime(part.body?.data ?? ""))
          .join("\n")
      : this.decodeMime(payload?.body?.data ?? "");

    return text || "";
  }

  private decodeMime(data: string) {
    return Buffer.from(data, "base64").toString("utf8");
  }

  private collectAttachmentParts(payload: any): any[] {
    const attachments: any[] = [];

    const walk = (part: any) => {
      if (part.filename && part.body?.attachmentId) {
        attachments.push({
          filename: part.filename,
          mimeType: part.mimeType,
          attachmentId: part.body.attachmentId,
          size: part.body.size,
        });
      }

      if (part.parts) {
        for (const child of part.parts) {
          walk(child);
        }
      }
    };

    walk(payload);

    return attachments;
  }
}

/*----------------------------------------------------------------------------*/
/*                              Type Definitions                              */
/*----------------------------------------------------------------------------*/

interface OAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri?: string;
}

interface GoogleOAuthConfig {
  client_id: string;
  client_secret: string;
  redirect_uris?: string[];
}

interface GoogleCredentialsFile {
  installed?: GoogleOAuthConfig;
  web?: GoogleOAuthConfig;
}

/*----------------------------------------------------------------------------*/
/*                                 Singleton                                  */
/*----------------------------------------------------------------------------*/

export const gmail = new Gmail();
