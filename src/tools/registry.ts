/* -------------------------------------------------------------------------- */
/*                                    Tools                                   */
/* -------------------------------------------------------------------------- */

/* --------------------------------- OpenAI -------------------------------- */
import codeInterpreter from "./openai/codeInterpreter.js";
import fileSearch from "./openai/fileSearch.js";
import imageGeneration from "./openai/imageGeneration.js";
import webSearch from "./openai/webSearch.js";
import toolSearch from "./openai/toolSearch.js";

/* ---------------------------------- Other --------------------------------- */
import computer from "./other/computer.js";
import editor from "./other/editor.js";
import images from "./other/images.js";
import askQuestions from "./other/ask-questions.js";
import checkSubagentJob from "./namespaces/sub-agents/check-subagent-job.js";
import runCoderAgent from "./namespaces/sub-agents/run-coder-agent.js";
import runDesignerAgent from "./namespaces/sub-agents/run-designer-agent.js";

/* -------------------------------------------------------------------------- */
/*                                 Namespaces                                 */
/* -------------------------------------------------------------------------- */

import {
  personalityNamespace,
  planningNamespace,
  terminalNamespace,
} from "./namespaces/registry.js";
import { computerNamespace } from "./namespaces/registry.js";
import { gmailNamespace } from "./namespaces/registry.js";
import { schedulerNamespace } from "./namespaces/registry.js";
import { invoiceNamespace } from "./namespaces/registry.js";
import { riotNamespace } from "./namespaces/registry.js";
import { memoryNamespace } from "./namespaces/registry.js";
import startCoderAgent from "./namespaces/sub-agents/start-coder-agent.js";
import startDesignerAgent from "./namespaces/sub-agents/start-designer-agent.js";

/* -------------------------------------------------------------------------- */
/*                                  Registry                                  */
/* -------------------------------------------------------------------------- */

export const tools = [
  // Built-in
  fileSearch,
  imageGeneration,
  webSearch,
  toolSearch,

  // Other
  computer,
  editor,
  askQuestions,

  checkSubagentJob,
  runCoderAgent,
  runDesignerAgent,

  // Namespaces
  ...terminalNamespace,
  ...gmailNamespace,
  ...schedulerNamespace,
  ...invoiceNamespace,
  ...riotNamespace,
  ...memoryNamespace,
  ...personalityNamespace,
  ...planningNamespace,
];

export const realtimeTools = [
  ...terminalNamespace,
  ...computerNamespace,
  ...gmailNamespace,
  ...schedulerNamespace,
  ...invoiceNamespace,
  ...riotNamespace,
  ...memoryNamespace,
  ...personalityNamespace,
  ...planningNamespace,

  images,
  checkSubagentJob,
  startCoderAgent,
  startDesignerAgent,
];

export const coderTools = [
  codeInterpreter,
  editor,
  askQuestions,
  ...terminalNamespace,
];

export const designerTools = [askQuestions];

/* -------------------------------------------------------------------------- */
/*                                   Utility                                  */
/* -------------------------------------------------------------------------- */

export const toolMap = new Map<string, (typeof tools)[number]>();
tools.forEach((tool) => toolMap.set(tool.name, tool));

export function getToolsByNames(names: string[]): (typeof tools)[number][] {
  return tools.filter((tool) => names.includes(tool.name));
}
