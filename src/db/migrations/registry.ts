/* -------------------------------------------------------------------------- */
/*                                 Migrations                                 */
/* -------------------------------------------------------------------------- */

import type { Migration } from "../../types/database.js";
import { migration as sessions } from "./001_sessions.js";
import { migration as scheduledTasks } from "./002_scheduled_tasks.js";

export const migrations: Migration[] = [sessions, scheduledTasks];
