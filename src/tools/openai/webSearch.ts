import { webSearchTool } from "@openai/agents";
import { WEB_SEARCH_OPTIONS } from "../../config.js";

export default webSearchTool(WEB_SEARCH_OPTIONS) as any;
