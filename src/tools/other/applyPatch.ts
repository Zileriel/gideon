import { promises as fs } from "node:fs";
import path from "node:path";
import { applyDiff, tool } from "@openai/agents";
import { z } from "zod";
import { EDITOR_NEEDS_APPROVAL } from "../../config.js";

const operationSchema = z.object({
  operation: z.enum(["create", "update", "delete"]),
  path: z.string().min(1).describe("File path, relative to workingDirectory unless absolute."),
  diff: z.string().optional().describe("Patch diff. Required for create and update."),
});

const applyPatch = tool({
  name: "apply_patch",
  description:
    "Create, update, or delete a file using a patch. workingDirectory is optional and defaults to the current process directory.",
  parameters: z.object({
    workingDirectory: z
      .string()
      .optional()
      .describe("Directory used to resolve relative file paths. Defaults to the current directory."),
    operations: z.array(operationSchema).min(1),
  }),
  needsApproval: EDITOR_NEEDS_APPROVAL,
  async execute({ workingDirectory, operations }) {
    const root = path.resolve(workingDirectory ?? process.cwd());

    try {
      const rootStats = await fs.stat(root);
      if (!rootStats.isDirectory()) {
        return { success: false, error: `Working directory is not a directory: "${root}"` };
      }

      const results: string[] = [];

      for (const operation of operations) {
        const target = path.resolve(root, operation.path);

        if (target !== root && !target.startsWith(`${root}${path.sep}`)) {
          return {
            success: false,
            error: `Path escapes working directory: "${operation.path}"`,
          };
        }

        if (operation.operation === "create") {
          if (operation.diff === undefined) {
            return { success: false, error: `Missing diff for create operation: "${operation.path}"` };
          }
          await fs.mkdir(path.dirname(target), { recursive: true });
          await fs.writeFile(target, applyDiff("", operation.diff, "create"), "utf8");
          results.push(`Created ${target}`);
        } else if (operation.operation === "update") {
          if (operation.diff === undefined) {
            return { success: false, error: `Missing diff for update operation: "${operation.path}"` };
          }
          const original = await fs.readFile(target, "utf8");
          await fs.writeFile(target, applyDiff(original, operation.diff), "utf8");
          results.push(`Updated ${target}`);
        } else {
          await fs.rm(target, { force: true });
          results.push(`Deleted ${target}`);
        }
      }

      return { success: true, data: results };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});

export default applyPatch;