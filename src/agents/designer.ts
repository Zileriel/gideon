import { Agent } from "@openai/agents";
import { DESIGNER_INSTRUCTIONS } from "../instructions/DESIGNER_INSTRUCTIONS.js";
import { OpenPencil } from "../integrations/mcp/open-pencil.js";

export const Designer = new Agent({
  name: "Designer",
  instructions: DESIGNER_INSTRUCTIONS,
  mcpServers: [OpenPencil.server],
});
