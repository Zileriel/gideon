export type MemoryRecord = {
  id: string;
  summary: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export type CreateMemoryOptions = {
  summary: string;
  content: string;
};

export type ListMemoriesOptions = {
  limit?: number;
  offset?: number;
};
