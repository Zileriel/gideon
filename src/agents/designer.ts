import { Agent } from "@openai/agents";
import { DESIGNER_INSTRUCTIONS } from "../instructions/DESIGNER_INSTRUCTIONS.js";
import { Figma } from "../integrations/mcp/figma.js";
import { designerTools } from "../tools/registry.js";

export const Designer = new Agent({
  name: "Designer",
  instructions: DESIGNER_INSTRUCTIONS,
  mcpServers: [Figma.server],
  tools: designerTools,
});
