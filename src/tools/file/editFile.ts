import { promises as fs } from "fs";
import path from "path";
import type { CustomTool } from "../../types/tool.js";

type Arguments = {
  patch: string;
};

type HunkLine = { kind: "context" | "add" | "del"; text: string };
type Hunk = { anchors: string[]; lines: HunkLine[] };

type AddOp = { type: "add"; path: string; content: string };
type DeleteOp = { type: "delete"; path: string };
type UpdateOp = {
  type: "update";
  path: string;
  moveTo?: string | undefined;
  hunks: Hunk[];
};
type Op = AddOp | DeleteOp | UpdateOp;

type PendingWrite =
  | {
      type: "write";
      path: string;
      content: string;
      hadTrailingNewline: boolean;
      eol: string;
      renameFrom?: string | undefined;
    }
  | { type: "delete"; path: string };

const BEGIN = "*** Begin Patch";
const END = "*** End Patch";
const ADD_PREFIX = "*** Add File: ";
const UPDATE_PREFIX = "*** Update File: ";
const DELETE_PREFIX = "*** Delete File: ";
const MOVE_PREFIX = "*** Move to: ";

function requireLine(lines: string[], idx: number, context: string): string {
  const line = lines[idx];
  if (line === undefined) {
    throw new Error(`Unexpected end of patch while parsing ${context}.`);
  }
  return line;
}

function parsePatch(patchText: string): Op[] {
  const rawLines = patchText.split(/\r\n|\n/);

  while (rawLines.length && rawLines[0]?.trim() === "") rawLines.shift();
  while (rawLines.length && rawLines[rawLines.length - 1]?.trim() === "") {
    rawLines.pop();
  }

  const firstLine = rawLines[0];
  const lastLine = rawLines[rawLines.length - 1];

  if (
    rawLines.length === 0 ||
    firstLine === undefined ||
    firstLine.trim() !== BEGIN
  ) {
    throw new Error(`Patch must start with "${BEGIN}"`);
  }
  if (lastLine === undefined || lastLine.trim() !== END) {
    throw new Error(`Patch must end with "${END}"`);
  }

  const lines = rawLines.slice(1, -1);
  const ops: Op[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = requireLine(lines, i, "patch body");

    if (line.startsWith(ADD_PREFIX)) {
      const filePath = line.slice(ADD_PREFIX.length).trim();
      i++;
      const contentLines: string[] = [];
      while (
        i < lines.length &&
        !isSectionHeader(requireLine(lines, i, `Add File "${filePath}"`))
      ) {
        const l = requireLine(lines, i, `Add File "${filePath}"`);
        if (l.startsWith("+")) {
          contentLines.push(l.slice(1));
        } else if (l.trim() === "") {
          contentLines.push("");
        } else {
          throw new Error(
            `Unexpected line in Add File section for "${filePath}": "${l}"`,
          );
        }
        i++;
      }
      ops.push({
        type: "add",
        path: filePath,
        content: contentLines.join("\n"),
      });
      continue;
    }

    if (line.startsWith(DELETE_PREFIX)) {
      const filePath = line.slice(DELETE_PREFIX.length).trim();
      i++;

      while (
        i < lines.length &&
        !isSectionHeader(requireLine(lines, i, `Delete File "${filePath}"`))
      ) {
        i++;
      }
      ops.push({ type: "delete", path: filePath });
      continue;
    }

    if (line.startsWith(UPDATE_PREFIX)) {
      const filePath = line.slice(UPDATE_PREFIX.length).trim();
      i++;
      let moveTo: string | undefined;
      const maybeMoveLine = lines[i];
      if (
        maybeMoveLine !== undefined &&
        maybeMoveLine.startsWith(MOVE_PREFIX)
      ) {
        moveTo = maybeMoveLine.slice(MOVE_PREFIX.length).trim();
        i++;
      }

      const hunks: Hunk[] = [];
      let current: Hunk | null = null;

      while (
        i < lines.length &&
        !isSectionHeader(requireLine(lines, i, `Update File "${filePath}"`))
      ) {
        const l = requireLine(lines, i, `Update File "${filePath}"`);

        if (l.startsWith("@@")) {
          const anchor = l.slice(2).trim();
          if (current && current.lines.length > 0) {
            hunks.push(current);
            current = null;
          }
          if (!current) current = { anchors: [], lines: [] };
          if (anchor !== "") current.anchors.push(anchor);
          i++;
          continue;
        }

        if (!current) current = { anchors: [], lines: [] };

        if (l.length === 0) {
          current.lines.push({ kind: "context", text: "" });
        } else if (l[0] === " ") {
          current.lines.push({ kind: "context", text: l.slice(1) });
        } else if (l[0] === "+") {
          current.lines.push({ kind: "add", text: l.slice(1) });
        } else if (l[0] === "-") {
          current.lines.push({ kind: "del", text: l.slice(1) });
        } else {
          current.lines.push({ kind: "context", text: l });
        }
        i++;
      }
      if (current) hunks.push(current);

      const updateOp: UpdateOp = { type: "update", path: filePath, hunks };
      if (moveTo !== undefined) updateOp.moveTo = moveTo;
      ops.push(updateOp);
      continue;
    }

    throw new Error(`Unrecognized line in patch: "${line}"`);
  }

  return ops;
}

function isSectionHeader(line: string): boolean {
  return (
    line.startsWith(ADD_PREFIX) ||
    line.startsWith(UPDATE_PREFIX) ||
    line.startsWith(DELETE_PREFIX)
  );
}

function normalize(s: string): string {
  return s.trim();
}

function findLineIndex(lines: string[], anchor: string, from: number): number {
  const target = normalize(anchor);
  for (let idx = from; idx < lines.length; idx++) {
    if (lines[idx] === anchor) return idx;
  }
  for (let idx = from; idx < lines.length; idx++) {
    const l = lines[idx];
    if (l !== undefined && normalize(l) === target) return idx;
  }
  // fallback: search whole file
  for (let idx = 0; idx < from; idx++) {
    const l = lines[idx];
    if (l !== undefined && normalize(l) === target) return idx;
  }
  return -1;
}

function blockMatchesAt(
  lines: string[],
  block: string[],
  start: number,
  cmp: (a: string, b: string) => boolean,
): boolean {
  if (start + block.length > lines.length) return false;
  for (let k = 0; k < block.length; k++) {
    const lineVal = lines[start + k];
    const blockVal = block[k];
    if (lineVal === undefined || blockVal === undefined) return false;
    if (!cmp(lineVal, blockVal)) return false;
  }
  return true;
}

function findBlockIndex(
  lines: string[],
  block: string[],
  from: number,
): number {
  if (block.length === 0) return from;

  const comparators: Array<(a: string, b: string) => boolean> = [
    (a, b) => a === b,
    (a, b) => a.replace(/\s+$/, "") === b.replace(/\s+$/, ""),
    (a, b) => a.trim() === b.trim(),
  ];

  for (const cmp of comparators) {
    for (let idx = from; idx <= lines.length - block.length; idx++) {
      if (blockMatchesAt(lines, block, idx, cmp)) return idx;
    }

    for (let idx = 0; idx < from; idx++) {
      if (blockMatchesAt(lines, block, idx, cmp)) return idx;
    }
  }

  return -1;
}

function applyHunksToContent(
  original: string,
  hunks: Hunk[],
  filePath: string,
): string {
  const eol = original.includes("\r\n") ? "\r\n" : "\n";
  const hadTrailingNewline =
    original.length === 0 ? false : /(\r\n|\n)$/.test(original);
  let lines = original.length === 0 ? [] : original.split(/\r\n|\n/);
  if (
    hadTrailingNewline &&
    lines.length > 0 &&
    lines[lines.length - 1] === ""
  ) {
    lines = lines.slice(0, -1);
  }

  let cursor = 0;

  for (const hunk of hunks) {
    for (const anchor of hunk.anchors) {
      const idx = findLineIndex(lines, anchor, cursor);
      if (idx === -1) {
        throw new Error(
          `Could not find anchor "@@ ${anchor}" in "${filePath}"`,
        );
      }
      cursor = idx + 1;
    }

    const oldBlock: string[] = [];
    const newBlock: string[] = [];
    for (const l of hunk.lines) {
      if (l.kind === "context") {
        oldBlock.push(l.text);
        newBlock.push(l.text);
      } else if (l.kind === "del") {
        oldBlock.push(l.text);
      } else {
        newBlock.push(l.text);
      }
    }

    if (oldBlock.length === 0) {
      lines.splice(cursor, 0, ...newBlock);
      cursor += newBlock.length;
      continue;
    }

    const matchIdx = findBlockIndex(lines, oldBlock, cursor);
    if (matchIdx === -1) {
      throw new Error(
        `Could not locate the context/removed lines for a hunk in "${filePath}". ` +
          `Make sure context lines match the file exactly (aside from whitespace).`,
      );
    }

    lines.splice(matchIdx, oldBlock.length, ...newBlock);
    cursor = matchIdx + newBlock.length;
  }

  let result = lines.join(eol);
  if (hadTrailingNewline) result += eol;
  return result;
}

export const editFile: CustomTool<Arguments> = {
  type: "function",
  name: "edit_file",
  description:
    "Edit text files by applying a V4A patch. The patch can update, add, or delete files.",
  parameters: {
    type: "object",
    properties: {
      patch: {
        type: "string",
        description:
          "V4A patch containing one or more Add, Update, or Delete file operations. For Update operations, use @@ anchors and '-'/'+' lines to remove and add text. Do not use line numbers.",
      },
    },
    required: ["patch"],
    additionalProperties: false,
  },

  async execute({ patch }) {
    try {
      const ops = parsePatch(patch);
      if (ops.length === 0) {
        return { success: false, error: "Patch contained no file operations." };
      }

      // Phase 1: validate and compute all changes in memory before touching disk.
      const pending: PendingWrite[] = [];
      const changedPaths: string[] = [];

      for (const op of ops) {
        const resolvedPath = path.resolve(op.path);

        if (op.type === "add") {
          try {
            await fs.access(resolvedPath);
            throw new Error(
              `File already exists: "${op.path}". Use Update File to modify it.`,
            );
          } catch (err: unknown) {
            const code = (err as NodeJS.ErrnoException)?.code;
            if (code !== "ENOENT") throw err;
          }
          pending.push({
            type: "write",
            path: resolvedPath,
            content: op.content,
            hadTrailingNewline: true,
            eol: "\n",
          });
          changedPaths.push(op.path);
        } else if (op.type === "delete") {
          await fs.access(resolvedPath);
          pending.push({ type: "delete", path: resolvedPath });
          changedPaths.push(op.path);
        } else {
          const original = await fs.readFile(resolvedPath, "utf8");
          const newContent = applyHunksToContent(original, op.hunks, op.path);
          const targetPath =
            op.moveTo !== undefined ? path.resolve(op.moveTo) : resolvedPath;

          const write: PendingWrite = {
            type: "write",
            path: targetPath,
            content: newContent,
            hadTrailingNewline: true,
            eol: "\n",
          };
          if (op.moveTo !== undefined) write.renameFrom = resolvedPath;
          pending.push(write);

          changedPaths.push(
            op.moveTo !== undefined ? `${op.path} -> ${op.moveTo}` : op.path,
          );
        }
      }

      // Phase 2: commit all changes.
      for (const pw of pending) {
        if (pw.type === "delete") {
          await fs.unlink(pw.path);
        } else {
          await fs.mkdir(path.dirname(pw.path), { recursive: true });
          await fs.writeFile(pw.path, pw.content, "utf8");
          if (pw.renameFrom !== undefined && pw.renameFrom !== pw.path) {
            await fs.unlink(pw.renameFrom);
          }
        }
      }

      return {
        success: true,
        changedFiles: changedPaths,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
};
