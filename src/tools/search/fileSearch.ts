import fs from "fs/promises";
import nodePath from "path";
import type { CustomTool } from "../../types/tool.js";

const DEFAULT_PATTERN = "**/*";
const DEFAULT_MAX_RESULTS = 200;
const MAX_RESULTS = 1000;

type Arguments = {
  path: string;
  pattern?: string | null;
  maxResults?: number | null;
};

function escapeRegex(value: string): string {
  return value.replace(/[|\\{}()[\]^$+?.]/g, "\\$&");
}

function globToRegExp(pattern: string): RegExp {
  const normalized = pattern.replace(/\\/g, "/").replace(/^\.\//, "");
  let regex = "^";

  for (let index = 0; index < normalized.length; index++) {
    const char = normalized[index];
    if (char === undefined) {
      break;
    }

    if (char === "*") {
      if (normalized[index + 1] === "*") {
        const next = normalized[index + 2];
        if (next === "/") {
          regex += "(?:.*\\/)?";
          index += 2;
        } else {
          regex += ".*";
          index += 1;
        }
        continue;
      }

      regex += "[^/]*";
      continue;
    }

    if (char === "?") {
      regex += "[^/]";
      continue;
    }

    if (char === "[") {
      const closeIndex = normalized.indexOf("]", index + 1);
      if (closeIndex > index + 1) {
        const segment = normalized.slice(index + 1, closeIndex);
        const inner = segment.replace(/\\/g, "\\\\").replace(/\]/g, "\\]");
        regex += `[${inner}]`;
        index = closeIndex;
        continue;
      }
    }

    regex += escapeRegex(char);
  }

  regex += "$";
  return new RegExp(regex);
}

function matchesGlob(relativePath: string, pattern: string): boolean {
  if (!pattern || pattern === "**") {
    return true;
  }

  const normalized = relativePath.replace(/\\/g, "/");
  const regex = globToRegExp(pattern);

  return regex.test(normalized) || regex.test(nodePath.basename(normalized));
}

async function collectFiles(
  directoryPath: string,
  rootPath: string,
  pattern: string,
  files: string[],
  limit: number,
): Promise<void> {
  if (files.length >= limit) {
    return;
  }

  const entries = await fs.readdir(directoryPath, { withFileTypes: true });

  for (const entry of entries) {
    if (files.length >= limit) {
      return;
    }

    const fullPath = nodePath.join(directoryPath, entry.name);

    if (entry.isDirectory()) {
      await collectFiles(fullPath, rootPath, pattern, files, limit);
      continue;
    }

    if (!entry.isFile()) {
      continue;
    }

    const relativePath = nodePath
      .relative(rootPath, fullPath)
      .replace(/\\/g, "/");
    if (matchesGlob(relativePath, pattern)) {
      files.push(fullPath);
    }
  }
}

export const fileSearch: CustomTool<Arguments> = {
  type: "function",
  name: "file_search",
  description:
    "Search for files under a root directory using a glob pattern and return matching file paths.",

  strict: true,

  parameters: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Absolute path to the directory to search under.",
      },
      pattern: {
        type: ["string", "null"],
        description:
          "Glob pattern relative to the root path, such as '**/*.ts', 'src/**/*.js', or '*.md'. Defaults to '**/*'.",
      },
      maxResults: {
        type: ["integer", "null"],
        description: `Maximum number of file paths to return. Defaults to ${DEFAULT_MAX_RESULTS}, capped at ${MAX_RESULTS}.`,
      },
    },
    required: ["path", "pattern", "maxResults"],
    additionalProperties: false,
  },

  async execute({ path: rootPath, pattern, maxResults }) {
    const trimmedPath = rootPath.trim();
    const effectivePattern = pattern ?? DEFAULT_PATTERN;
    const requestedLimit =
      maxResults && maxResults > 0
        ? Math.floor(maxResults)
        : DEFAULT_MAX_RESULTS;
    const effectiveLimit = Math.min(requestedLimit, MAX_RESULTS);

    try {
      const stats = await fs.stat(trimmedPath);
      const searchRoot = stats.isDirectory()
        ? trimmedPath
        : nodePath.dirname(trimmedPath);

      const files: string[] = [];
      if (stats.isDirectory()) {
        await collectFiles(
          trimmedPath,
          trimmedPath,
          effectivePattern,
          files,
          effectiveLimit,
        );
      } else if (stats.isFile()) {
        const relativePath = nodePath
          .relative(searchRoot, trimmedPath)
          .replace(/\\/g, "/");
        if (matchesGlob(relativePath, effectivePattern)) {
          files.push(trimmedPath);
        }
      }

      return {
        success: true,
        data: files,
        rootPath: searchRoot,
        pattern: effectivePattern,
        totalMatches: files.length,
        truncated: files.length >= effectiveLimit,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
};
