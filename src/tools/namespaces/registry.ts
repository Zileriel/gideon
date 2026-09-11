import { toolNamespace } from "@openai/agents";

/* -------------------------------- Terminal -------------------------------- */

import getTerminalOutput from "./terminal/getTerminalOutput.js";
import killTerminal from "./terminal/killTerminal.js";
import runInTerminal from "./terminal/runInTerminal.js";
import sendToTerminal from "./terminal/sendToTerminal.js";

/* -------------------------------------------------------------------------- */
/*                                  Registry                                  */
/* -------------------------------------------------------------------------- */

export const terminalNamespace = toolNamespace({
  name: "execution",
  description: "Terminal tools for persistent terminal session management.",
  tools: [getTerminalOutput, killTerminal, runInTerminal, sendToTerminal],
});
