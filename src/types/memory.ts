export type MemoryRecord = {
  id: string;
  content: string;
  summary: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
};

export type AddMemoryInput = {
  content: string;
  summary?: string;
  tags?: string[];
};

export type UpdateMemoryInput = {
  content?: string;
  summary?: string;
  tags?: string[];
};

export type FindMemoriesOptions = {
  query: string;
  limit?: number;
};

export type ListMemoriesOptions = {
  limit?: number;
};
