/* -------------------------------------------------------------------------- */
/*                                    Core                                    */
/* -------------------------------------------------------------------------- */

export { Gideon } from "./agents/gideon.js";
export type { ApprovalPolicy } from "./agents/gideon.js";

export { GideonCall } from "./agents/realtime.js";

export { Coder } from "./agents/coder.js";
export { Designer } from "./agents/designer.js";

/* -------------------------------------------------------------------------- */
/*                                   Stores                                   */
/* -------------------------------------------------------------------------- */

export { SessionStore } from "./db/stores/session.js";
export type { CreateSessionOptions } from "./db/stores/session.js";
export { MemoryStore } from "./db/stores/memory.js";
export { PersonalityStore } from "./db/stores/personality.js";
export { PlanStore } from "./db/stores/plan.js";

/* -------------------------------------------------------------------------- */
/*                                    Types                                   */
/* -------------------------------------------------------------------------- */

export type { GideonContext } from "./types/context.js";

export type {
  SessionRecord,
  SessionSummary,
  SessionOptions,
  ListSessionsOptions,
} from "./types/session.js";

export type {
  MemoryRecord,
  CreateMemoryOptions,
  ListMemoriesOptions,
} from "./types/memory.js";

export type {
  TaskRecord,
  TaskStatus,
  CreateTaskOptions,
  ListTasksOptions,
} from "./types/task.js";

export type {
  ScheduledTaskRecord,
  ScheduledTaskStatus,
  RecurrenceRule,
  CreateScheduledTaskOptions,
  ListScheduledTasksOptions,
} from "./types/schedule.js";

export type { PersonalityTraitRecord, Trait } from "./types/personality.js";

export type {
  QuestionRequest,
  QuestionAnswer,
  QuestionType,
  QuestionHandler,
} from "./types/question.js";

export type { SubAgentEvent, SubAgentEventListener } from "./types/subagent.js";

export type {
  SubAgentJob,
  SubAgentJobStatus,
  SubAgentJobListener,
} from "./sub-agents/subAgentJobs.js";

export type {
  GideonRunEvent,
  GideonRunEventListener,
  GideonRunHandle,
} from "./types/run.js";
