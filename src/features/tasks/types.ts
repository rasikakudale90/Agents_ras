export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";
export type TaskStatusFilter = "all" | "pending" | "completed";
export type TaskSortField = "dueDate" | "priority" | "createdAt";
export type SortOrder = "asc" | "desc";

export interface TaskDTO {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  priority: TaskPriority;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskListResponse {
  items: TaskDTO[];
  total: number;
  limit: number;
  offset: number;
}

export interface TaskQueryFilters {
  status: TaskStatusFilter;
  priority?: TaskPriority;
  dueBefore?: string;
  dueAfter?: string;
  q?: string;
  sortBy: TaskSortField;
  sortOrder: SortOrder;
  limit?: number;
  offset?: number;
}

export interface CreateTaskPayload {
  title: string;
  description?: string | null;
  dueDate?: string | null;
  priority: TaskPriority;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string | null;
  dueDate?: string | null;
  priority?: TaskPriority;
  completed?: boolean;
}
