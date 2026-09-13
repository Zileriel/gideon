/* -------------------------------------------------------------------------- */
/*                                 Migrations                                 */
/* -------------------------------------------------------------------------- */

import type { Migration } from "../../types/database.js";
import { migration as sessions } from "./001_sessions.js";
import { migration as scheduledTasks } from "./002_scheduled_tasks.js";
import { migration as scheduledTaskResults } from "./003_scheduled_tasks_last_result.js";
import { migration as memories } from "./004_memories.js";

export const migrations: Migration[] = [
  sessions,
  scheduledTasks,
  scheduledTaskResults,
  memories,
];
