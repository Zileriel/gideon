import fs from "fs/promises";
import nodePath from "path";
import type { CustomTool } from "../../types/tool.js";

const DEFAULT_MAX_RESULTS = 100;
const MAX_RESULTS = 1000;

type Arguments = {
  path: string;
  query: string;
  isRegex?: boolean | null;
  glob?: string | null;
  maxResults?: number | null;
  caseSensitive?: boolean | null;
};

type MatchLocation = {
  path: string;
  line: number;
  column: number;
  match: string;
  snippet: string;
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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
        const inner = segment.replace(/\]/g, "\\]");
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

function matchesGlob(relativePath: string, pattern?: string | null): boolean {
  if (!pattern || pattern.trim() === "") {
    return true;
  }

  const normalized = relativePath.replace(/\\/g, "/");
  const regex = globToRegExp(pattern);
  return regex.test(normalized) || regex.test(nodePath.basename(normalized));
}

async function collectCandidateFiles(
  directoryPath: string,
  rootPath: string,
  glob: string | null | undefined,
): Promise<string[]> {
  const files: string[] = [];

  const entries = await fs.readdir(directoryPath, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = nodePath.join(directoryPath, entry.name);

    if (entry.isDirectory()) {
      const nested = await collectCandidateFiles(fullPath, rootPath, glob);
      files.push(...nested);
      continue;
    }

    if (!entry.isFile()) {
      continue;
    }

    const relativePath = nodePath
      .relative(rootPath, fullPath)
      .replace(/\\/g, "/");
    if (matchesGlob(relativePath, glob)) {
      files.push(fullPath);
    }
  }

  return files;
}

function readSnippet(line: string, index: number, matchText: string): string {
  const start = Math.max(0, index - 20);
  const end = Math.min(line.length, index + matchText.length + 20);
  const snippet = line.slice(start, end);
  return snippet.trim();
}

export const textSearch: CustomTool<Arguments> = {
  type: "function",
  name: "text_search",
  description:
    "Search file contents for a literal string or a regular expression. Returns matching locations and snippets, optionally filtered by a glob pattern.",

  strict: true,

  parameters: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Absolute path to the directory or file to search under.",
      },
      query: {
        type: "string",
        description: "Literal text or regular expression to search for.",
      },
      isRegex: {
        type: ["boolean", "null"],
        description:
          "Whether the query is a regular expression. Defaults to false.",
      },
      glob: {
        type: ["string", "null"],
        description:
          "Optional glob filter, such as '**/*.ts' or 'src/**/*.js'.",
      },
      maxResults: {
        type: ["integer", "null"],
        description: `Maximum number of matches to return. Defaults to ${DEFAULT_MAX_RESULTS}, capped at ${MAX_RESULTS}.`,
      },
      caseSensitive: {
        type: ["boolean", "null"],
        description:
          "Whether to treat the query as case-sensitive. Defaults to false.",
      },
    },
    required: [
      "path",
      "query",
      "isRegex",
      "glob",
      "maxResults",
      "caseSensitive",
    ],
    additionalProperties: false,
  },

  async execute({
    path: rootPath,
    query,
    isRegex = false,
    glob,
    maxResults,
    caseSensitive = false,
  }) {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      return {
        success: false,
        error: "Query cannot be empty.",
      };
    }

    const requestedLimit =
      maxResults && maxResults > 0
        ? Math.floor(maxResults)
        : DEFAULT_MAX_RESULTS;
    const effectiveLimit = Math.min(requestedLimit, MAX_RESULTS);

    try {
      const stats = await fs.stat(rootPath);
      const searchRoot = stats.isDirectory()
        ? rootPath
        : nodePath.dirname(rootPath);

      const candidateFiles = stats.isDirectory()
        ? await collectCandidateFiles(rootPath, rootPath, glob)
        : matchesGlob(
              nodePath.relative(searchRoot, rootPath).replace(/\\/g, "/"),
              glob,
            )
          ? [rootPath]
          : [];

      const matches: MatchLocation[] = [];

      for (const filePath of candidateFiles) {
        if (matches.length >= effectiveLimit) {
          break;
        }

        const buffer = await fs.readFile(filePath);
        if (buffer.includes(0)) {
          continue;
        }

        const text = buffer.toString("utf8");
        const lines = text.split(/\r?\n/);

        const regexFlags = `${caseSensitive ? "" : "i"}g`;
        const pattern = isRegex ? trimmedQuery : escapeRegex(trimmedQuery);
        const matcher = new RegExp(pattern, regexFlags);

        for (let index = 0; index < lines.length; index++) {
          const line = lines[index] ?? "";

          if (matches.length >= effectiveLimit) {
            break;
          }

          const lineMatches = [...line.matchAll(matcher)];
          for (const match of lineMatches) {
            const matchText = match[0] || trimmedQuery;
            const column = (match.index ?? 0) + 1;
            const snippet = readSnippet(line, match.index ?? 0, matchText);

            matches.push({
              path: filePath,
              line: index + 1,
              column,
              match: matchText,
              snippet,
            });

            if (matches.length >= effectiveLimit) {
              break;
            }
          }
        }
      }

      return {
        success: true,
        data: {
          query: trimmedQuery,
          isRegex,
          glob: glob ?? null,
          caseSensitive,
          rootPath: searchRoot,
          matches,
          totalMatches: matches.length,
          scannedFiles: candidateFiles.length,
          truncated: matches.length >= effectiveLimit,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
};
