/* -------------------------------------------------------------------------- */
/*                                    Tools                                   */
/* -------------------------------------------------------------------------- */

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

/* -------------------------------------------------------------------------- */
/*                                  Registry                                  */
/* -------------------------------------------------------------------------- */

export const tools = [
  // Built-in
  codeInterpreter,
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
];
