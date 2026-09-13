import { anthropic } from "@ai-sdk/anthropic";
import { Agent } from "@openai/agents";
import { aisdk } from "@openai/agents-extensions/ai-sdk";
import { CODER_INSTRUCTIONS } from "../instructions/CODER_INSTRUCTIONS.js";
import { coderTools } from "../tools/registry.js";
import { OPENAI_DEFAULT_MODEL } from "../config.js";
import { Github } from "../integrations/mcp/github.js";

const claude = aisdk(anthropic("claude-sonnet-5"));

export const Coder = new Agent({
  name: "Coder",
  instructions: CODER_INSTRUCTIONS,
  model: OPENAI_DEFAULT_MODEL,
  tools: coderTools,
  mcpServers: [Github.server],
});
