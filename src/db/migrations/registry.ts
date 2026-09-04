/* -------------------------------------------------------------------------- */
/*                                 Migrations                                 */
/* -------------------------------------------------------------------------- */

import type { Migration } from "../../types/database.js";
import { migration as sessions } from "./001_sessions.js";

export const migrations: Migration[] = [sessions];
