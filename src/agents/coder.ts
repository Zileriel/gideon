import { anthropic } from "@ai-sdk/anthropic";
import { Agent } from "@openai/agents";
import { aisdk } from "@openai/agents-extensions/ai-sdk";
import { CODER_INSTRUCTIONS } from "../instructions/CODER_INSTRUCTIONS.js";
import { OPENAI_DEFAULT_MODEL } from "../config.js";
import { Github } from "../integrations/mcp/github.js";
import { terminalNamespace } from "../tools/namespaces/registry.js";
import askQuestions from "../tools/other/ask-questions.js";
import editor from "../tools/other/editor.js";
import codeInterpreter from "../tools/openai/codeInterpreter.js";
import { Godot } from "../integrations/mcp/godot.js";

const claude = aisdk(anthropic("claude-sonnet-5"));

export const Coder = new Agent({
  name: "Coder",
  instructions: CODER_INSTRUCTIONS,
  model: OPENAI_DEFAULT_MODEL,
  tools: [codeInterpreter, editor, askQuestions, ...terminalNamespace],
  mcpServers: [Github.server, Godot.server],
});
