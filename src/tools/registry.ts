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
import status from "./other/status.js";

/* -------------------------------------------------------------------------- */
/*                                 Namespaces                                 */
/* -------------------------------------------------------------------------- */

import { terminalNamespace } from "./namespaces/registry.js";
import { computerNamespace } from "./namespaces/registry.js";
import { gmailNamespace } from "./namespaces/registry.js";
import { schedulerNamespace } from "./namespaces/registry.js";
import { invoiceNamespace } from "./namespaces/registry.js";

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
  status,

  // Namespaces
  ...terminalNamespace,
  ...gmailNamespace,
  ...schedulerNamespace,
  ...invoiceNamespace,
];

export const realtimeTools = [
  ...terminalNamespace,
  ...computerNamespace,
  ...gmailNamespace,
  ...schedulerNamespace,
  ...invoiceNamespace,

  status,
  images,
];

export const coderTools = [codeInterpreter, editor, ...terminalNamespace];

/* -------------------------------------------------------------------------- */
/*                                   Utility                                  */
/* -------------------------------------------------------------------------- */

export const toolMap = new Map<string, (typeof tools)[number]>();
tools.forEach((tool) => toolMap.set(tool.name, tool));

export function getToolsByNames(names: string[]): (typeof tools)[number][] {
  return tools.filter((tool) => names.includes(tool.name));
}
