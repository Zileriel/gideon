import { promises as fs } from "node:fs";
import path from "node:path";
import {
  applyPatchTool,
  applyDiff,
  type Editor,
  type ApplyPatchResult,
} from "@openai/agents";
import { EDITOR_NEEDS_APPROVAL } from "../../config.js";

function failure(error: unknown): ApplyPatchResult {
  const message = error instanceof Error ? error.message : String(error);
  return { status: "failed", output: message };
}

const editor: Editor = {
  async createFile(operation) {
    try {
      const target = path.resolve(operation.path);

      await fs.mkdir(path.dirname(target), { recursive: true });

      const content = applyDiff("", operation.diff, "create");

      await fs.writeFile(target, content, "utf-8");

      return {
        status: "completed",
        output: `Created ${target}`,
      };
    } catch (error) {
      return failure(error);
    }
  },

  async updateFile(operation) {
    try {
      const target = path.resolve(operation.path);
      const original = await fs.readFile(target, "utf-8");
      const patched = applyDiff(original, operation.diff);

      await fs.writeFile(target, patched, "utf-8");

      return {
        status: "completed",
        output: `Updated ${target}`,
      };
    } catch (error) {
      return failure(error);
    }
  },

  async deleteFile(operation) {
    try {
      const target = path.resolve(operation.path);

      await fs.rm(target, { force: true });

      return {
        status: "completed",
        output: `Deleted ${target}`,
      };
    } catch (error) {
      return failure(error);
    }
  },
};

export default applyPatchTool({
  editor,
  needsApproval: EDITOR_NEEDS_APPROVAL,
});
