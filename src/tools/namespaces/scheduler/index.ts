import { toolNamespace } from "@openai/agents";

import scheduleTask from "./scheduleTask.js";
import listScheduledTasks from "./listScheduledTasks.js";
import getScheduledTask from "./getScheduledTask.js";
import pauseScheduledTask from "./pauseScheduledTask.js";
import resumeScheduledTask from "./resumeScheduledTask.js";
import cancelScheduledTask from "./cancelScheduledTask.js";
import deleteScheduledTask from "./deleteScheduledTask.js";
import runScheduledTaskNow from "./runScheduledTaskNow.js";

export const schedulerNamespace = toolNamespace({
  name: "scheduler",

  description:
    "Tools for scheduling prompts to run automatically in the future, either once or on a recurring cadence.",

  tools: [
    scheduleTask,
    listScheduledTasks,
    getScheduledTask,
    pauseScheduledTask,
    resumeScheduledTask,
    cancelScheduledTask,
    deleteScheduledTask,
    runScheduledTaskNow,
  ],
});
