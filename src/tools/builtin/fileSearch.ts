import { fileSearchTool } from "@openai/agents";
import { FILE_SEARCH_OPTIONS } from "../../config.js";
import { systemFiles, userFiles } from "../../files/registry.js";

export default fileSearchTool(
  [userFiles.id, systemFiles.id],
  FILE_SEARCH_OPTIONS,
) as any;
