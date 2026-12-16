"use client";

import useSWR, { mutate as globalMutate } from "swr";
import { apiFetch } from "@/features/shared/api-client";
import type {
  CreateTaskPayload,
  TaskDTO,
  TaskListResponse,
  TaskQueryFilters,
  UpdateTaskPayload,
} from "./types";

export const TASKS_API_PREFIX = "/api/tasks";

export function buildTasksQueryString(filters: TaskQueryFilters): string {
  const params = new URLSearchParams();
  params.set("status", filters.status);
  if (filters.priority) params.set("priority", filters.priority);
  if (filters.dueBefore) params.set("dueBefore", filters.dueBefore);
  if (filters.dueAfter) params.set("dueAfter", filters.dueAfter);
  if (filters.q && filters.q.trim().length > 0) params.set("q", filters.q.trim());
  params.set("sortBy", filters.sortBy);
  params.set("sortOrder", filters.sortOrder);
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters.offset !== undefined) params.set("offset", String(filters.offset));
  return params.toString();
}

export async function invalidateAllTaskCaches(): Promise<void> {
  await globalMutate(
    (key) => typeof key === "string" && key.startsWith(TASKS_API_PREFIX),
    undefined,
    { revalidate: true },
  );
}

export function useTasks(filters: TaskQueryFilters) {
  const qs = buildTasksQueryString(filters);
  const key = `${TASKS_API_PREFIX}?${qs}`;

  const swr = useSWR<TaskListResponse>(key, (url: string) => apiFetch<TaskListResponse>(url), {
    revalidateOnFocus: true,
    keepPreviousData: true,
  });

  return {
    ...swr,
    cacheKey: key,
  };
}

export async function createTaskRequest(payload: CreateTaskPayload): Promise<TaskDTO> {
  const created = await apiFetch<TaskDTO>(TASKS_API_PREFIX, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  await invalidateAllTaskCaches();
  return created;
}

export async function updateTaskRequest(taskId: string, payload: UpdateTaskPayload): Promise<TaskDTO> {
  const updated = await apiFetch<TaskDTO>(`${TASKS_API_PREFIX}/${taskId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  await invalidateAllTaskCaches();
  return updated;
}

export async function completeTaskRequest(taskId: string): Promise<TaskDTO> {
  const completed = await apiFetch<TaskDTO>(`${TASKS_API_PREFIX}/${taskId}/complete`, {
    method: "POST",
  });
  await invalidateAllTaskCaches();
  return completed;
}

export async function deleteTaskRequest(taskId: string): Promise<void> {
  await apiFetch<void>(`${TASKS_API_PREFIX}/${taskId}`, {
    method: "DELETE",
  });
  await invalidateAllTaskCaches();
}
