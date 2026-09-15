import "dotenv/config";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { setTracingDisabled } from "@openai/agents";
import { Gideon } from "./agents/gideon.js";
import { normalizeTextChunk } from "./utils/text.js";
import { Logger } from "./utils/logger.js";
import { Github } from "./integrations/mcp/github.js";
import { Powerpoint } from "./integrations/mcp/powerpoint.js";

setTracingDisabled(true);
Logger.configureFileLogging();

const HOST = process.env.GIDEON_SERVER_HOST ?? "127.0.0.1";
const PORT = Number(process.env.GIDEON_SERVER_PORT ?? 42690);
const MAX_BODY_BYTES = 1024 * 1024;

interface ChatRequest {
  prompt?: string;
  session?: string;
}

interface ChatResponse {
  output: string;
}

function sendJson(
  response: ServerResponse,
  status: number,
  body: unknown,
) {
  const payload = JSON.stringify(body);
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("Content-Length", Buffer.byteLength(payload));
  response.end(payload);
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;

  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;

    if (size > MAX_BODY_BYTES) {
      throw new Error("Request body is too large.");
    }

    chunks.push(buffer);
  }

  const text = Buffer.concat(chunks).toString("utf8");
  return JSON.parse(text);
}

async function handleChat(request: IncomingMessage, response: ServerResponse) {
  const body = (await readJson(request)) as ChatRequest;
  const prompt = body.prompt?.trim();

  if (!prompt) {
    sendJson(response, 400, { error: "prompt is required" });
    return;
  }

  const session = body.session?.trim();
  const run = await Gideon.run(
    prompt,
    session ? { session: Gideon.resumeSession(session) } : undefined,
  );

  let output = "";

  for await (const chunk of run.textStream) {
    output += normalizeTextChunk(chunk);
  }

  await run.completed;

  const result: ChatResponse = { output };
  sendJson(response, 200, result);
}

async function handleRequest(request: IncomingMessage, response: ServerResponse) {
  if (request.method === "OPTIONS") {
    response.statusCode = 204;
    response.setHeader("Access-Control-Allow-Origin", "http://127.0.0.1");
    response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type");
    response.end();
    return;
  }

  if (request.method === "GET" && request.url === "/health") {
    sendJson(response, 200, { status: "ok", service: "gideon" });
    return;
  }

  if (request.method === "POST" && request.url === "/v1/chat") {
    try {
      await handleChat(request, response);
    } catch (error) {
      Logger.error("server", "Command Palette request failed", error);
      sendJson(response, 500, {
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
    return;
  }

  sendJson(response, 404, { error: "not found" });
}

export function startServer() {
  const server = createServer((request, response) => {
    void handleRequest(request, response);
  });

  server.listen(PORT, HOST, () => {
    console.log(`Gideon server listening on http://${HOST}:${PORT}`);
  });

  return server;
}

const server = startServer();

const shutdown = async () => {
  server.close();
  await Github.server.close().catch(() => {});
  await Powerpoint.close().catch(() => {});
};

process.once("SIGINT", () => void shutdown().finally(() => process.exit(0)));
process.once("SIGTERM", () => void shutdown().finally(() => process.exit(0)));
