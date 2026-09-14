export type TaskStatus =
  | "pending"
  | "in_progress"
  | "blocked"
  | "done"
  | "cancelled";

export type TaskRecord = {
  id: string;
  sessionId: string | null;
  title: string;
  status: TaskStatus;
  notes: string | null;
  position: number;
  createdAt: string;
  updatedAt: string;
};

export type CreateTaskOptions = {
  title: string;
  sessionId?: string | null;
  notes?: string | null;
  status?: TaskStatus;
};

export type ListTasksOptions = {
  sessionId?: string | null;
  status?: TaskStatus;
  includeAllSessions?: boolean;
};
