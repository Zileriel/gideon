import os from "node:os";
import path from "node:path";

/* -------------------------------------------------------------------------- */
/*                                   Models                                   */
/* -------------------------------------------------------------------------- */

/* --------------------------------- Openai --------------------------------- */
export const OPENAI_DEFAULT_MODEL = "gpt-5.6-luna";
export const IMAGE_GENERATION_MODEL = "gpt-image-2.5-flare";
export const ROUTER_MODEL = "gpt-5-nano";

/* -------------------------------- Anthropic ------------------------------- */
export const CLAUDE_DEFAULT_MODEL = "claude-sonnet-5";

/* -------------------------------------------------------------------------- */
/*                                Tool Options                                */
/* -------------------------------------------------------------------------- */

export const WEB_SEARCH_OPTIONS = { searchContextSize: "medium" } as const;
export const FILE_SEARCH_OPTIONS = { maxNumResults: 3 } as const;
export const IMAGE_GENERATION_OPTIONS = {
  model: IMAGE_GENERATION_MODEL,
  size: "1024x1024",
} as const;

/* -------------------------------------------------------------------------- */
/*                                 Permissions                                */
/* -------------------------------------------------------------------------- */

export const EDITOR_NEEDS_APPROVAL = false;
export const SHELL_NEEDS_APPROVAL = false;

/* -------------------------------------------------------------------------- */
/*                                  Database                                  */
/* -------------------------------------------------------------------------- */

export const DATABASE_PATH = path.join(os.homedir(), ".gideon", "gideon.db");

/* -------------------------------------------------------------------------- */
/*                                  Sessions                                  */
/* -------------------------------------------------------------------------- */

export const SESSION_TITLE_MAX_LENGTH = 60;

/* -------------------------------------------------------------------------- */
/*                                   Images                                   */
/* -------------------------------------------------------------------------- */

export const IMAGES_PATH = path.join(os.homedir(), ".gideon", "images");

/* -------------------------------------------------------------------------- */
/*                                  Invoices                                  */
/* -------------------------------------------------------------------------- */

export const INVOICES_PATH = path.join(os.homedir(), ".gideon", "invoices");

/* -------------------------------------------------------------------------- */
/*                                    Other                                   */
/* -------------------------------------------------------------------------- */

export const USER_NAME = "Herkus";
