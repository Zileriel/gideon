import {
  shellTool,
  type Shell,
  type ShellAction,
  type ShellOutputResult,
  type ShellResult,
} from "@openai/agents";
import { SHELL_NEEDS_APPROVAL } from "../../config.js";
import { Terminal } from "../../integrations/shell.js";

const cwd = process.cwd();

//#region Helper Functions

async function runShellCommand(
  command: string,
  action: ShellAction,
): Promise<ShellOutputResult> {
  const result = await Terminal.runCommand(command, {
    cwd,
    timeoutMs: action.timeoutMs,
    maxOutputBytes: action.maxOutputLength,
  });

  return {
    stdout: result.stdout,
    stderr: result.stderr,
    outcome: result.outcome,
  };
}

//#endregion

const shell: Shell = {
  async run(action: ShellAction): Promise<ShellResult> {
    const output: ShellResult["output"] = [];

    for (const command of action.commands) {
      output.push(await runShellCommand(command, action));
    }

    return {
      output,
    };
  },
};

export default shellTool({ shell, needsApproval: SHELL_NEEDS_APPROVAL }) as any;
