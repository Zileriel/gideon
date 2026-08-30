import type {
  NamespaceTool,
  CustomTool,
  OpenAITool,
  BuiltInTool,
} from "../types/tool.js";
import AI from "../core/openai.js";
import { listDirectory } from "./file/listDirectory.js";
import { generateImage } from "./file/generateImage.js";
import { fileSearch as fileSearchTool } from "./search/fileSearch.js";
import { textSearch as textSearchTool } from "./search/textSearch.js";
import { fileSearch } from "./builtin/fileSearch.js";
import { toolSearch } from "./builtin/toolSearch.js";
import { webSearch } from "./builtin/webSearch.js";
import { runInTerminal } from "./execute/runInTerminal.js";
import { getTerminalOutput } from "./execute/getTerminalOutput.js";
import { sendToTerminal } from "./execute/sendToTerminal.js";
import { killTerminal } from "./execute/killTerminal.js";

/**
 * TODO:
 * ? Eventually each tool entry will be an object { name, tool }
 * ? Allowing us to filter out tools based on configurations
 * ? We'll have an array of all tools, then we'll filter them out
 * ? and pass them to namespaces afterwards.
 * * Only filtered tools will be exported.
 */

const namespaces: NamespaceTool[] = [];

/* -------------------------------------------------------------------------- */
/*                                 Namespaces                                 */
/* -------------------------------------------------------------------------- */

/* ---------------------------------- Agent --------------------------------- */
namespaces.push({
  type: "namespace",
  name: "agent",
  description: "",
  tools: [],
});
/* --------------------------------- Browser -------------------------------- */
namespaces.push({
  type: "namespace",
  name: "browser",
  description: "",
  tools: [],
});
/* --------------------------------- Desktop -------------------------------- */
namespaces.push({
  type: "namespace",
  name: "desktop",
  description: "",
  tools: [],
});
/* --------------------------------- Execute -------------------------------- */
namespaces.push({
  type: "namespace",
  name: "execute",
  description: "",
  tools: AI.normalizeTools([
    runInTerminal,
    getTerminalOutput,
    sendToTerminal,
    killTerminal,
  ]),
});
/* ---------------------------------- File ---------------------------------- */
namespaces.push({
  type: "namespace",
  name: "file",
  description: "",
  tools: AI.normalizeTools([listDirectory, generateImage]),
});
/* --------------------------------- Process -------------------------------- */
namespaces.push({
  type: "namespace",
  name: "process",
  description: "",
  tools: [],
});
/* --------------------------------- Search --------------------------------- */
namespaces.push({
  type: "namespace",
  name: "search",
  description: "",
  tools: AI.normalizeTools([fileSearchTool, textSearchTool]),
});
/* ----------------------------------- Web ---------------------------------- */
namespaces.push({
  type: "namespace",
  name: "web",
  description: "",
  tools: [],
});

/* -------------------------------------------------------------------------- */
/*                                   EXPORTS                                  */
/* -------------------------------------------------------------------------- */

export const customTools: CustomTool[] = [];
export const builtInTools: BuiltInTool[] = [fileSearch, toolSearch, webSearch];
export const tools: OpenAITool[] = [...namespaces, ...builtInTools];
