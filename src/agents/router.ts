import { Agent } from "@openai/agents";
import { ROUTER_MODEL } from "../config.js";
import { ROUTER_INSTRUCTIONS } from "../instructions/ROUTER_INSTRUCTIONS.js";

export const Router = new Agent({
  name: "Router",
  instructions: ROUTER_INSTRUCTIONS,
  model: ROUTER_MODEL,
  tools: [],
  handoffs: [],
});
