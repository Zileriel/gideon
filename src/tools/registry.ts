/* -------------------------------------------------------------------------- */
/*                                    Tools                                   */
/* -------------------------------------------------------------------------- */
import { updateStatus } from "./updateStatus.js";

/* --------------------------------- Builtin -------------------------------- */
import codeInterpreter from "./builtin/codeInterpreter.js";
import fileSearch from "./builtin/fileSearch.js";
import imageGeneration from "./builtin/imageGeneration.js";
import webSearch from "./builtin/webSearch.js";
import toolSearch from "./builtin/toolSearch.js";

/* ---------------------------------- Other --------------------------------- */
import computer from "./other/computer.js";
import editor from "./other/editor.js";
import shell from "./other/shell.js";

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
  shell,

  // Namespaces
  ...terminalNamespace,
  ...gmailNamespace,
  ...schedulerNamespace,
  ...invoiceNamespace,

  updateStatus,
];

export const realtimeTools = [
  ...terminalNamespace,
  ...computerNamespace,
  ...gmailNamespace,
  ...schedulerNamespace,
  ...invoiceNamespace,
  updateStatus,
];

/* -------------------------------------------------------------------------- */
/*                                   Utility                                  */
/* -------------------------------------------------------------------------- */

export const toolMap = new Map<string, (typeof tools)[number]>();
tools.forEach((tool) => toolMap.set(tool.name, tool));

export function getToolsByNames(names: string[]): (typeof tools)[number][] {
  return tools.filter((tool) => names.includes(tool.name));
}
