import { anthropic } from "@ai-sdk/anthropic";
import { Agent } from "@openai/agents";
import { aisdk } from "@openai/agents-extensions/ai-sdk";
import { CODER_INSTRUCTIONS } from "../instructions/CODER_INSTRUCTIONS.js";
import { tools } from "../tools/registry.js";

const claude = aisdk(anthropic("claude-sonnet-5"));

export const Coder = new Agent({
  name: "Coder",
  instructions: CODER_INSTRUCTIONS,
  model: claude,
  modelSettings: {
    providerData: {
      anthropic: {
        cacheControl: {
          type: "ephemeral",
        },
      },
    },
  },
  tools,
});
