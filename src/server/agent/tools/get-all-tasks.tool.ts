import { tool } from "ai";
import { z } from "zod";
import {
  SORT_ORDERS,
  TASK_PRIORITIES,
  TASK_SORT_FIELDS,
  TASK_STATUS_FILTERS,
  type UserContext,
} from "@/server/domain/tasks/task";
import type { TaskService } from "@/server/services/task.service";
import { toToolFailure, toolOk } from "./tool-result";

const getAllTasksToolSchema = z
  .object({
    status: z.enum(TASK_STATUS_FILTERS).optional(),
    priority: z.enum(TASK_PRIORITIES).optional(),
    dueBefore: z.string().trim().min(1).optional(),
    dueAfter: z.string().trim().min(1).optional(),
    q: z.string().trim().max(200).optional(),
    sortBy: z.enum(TASK_SORT_FIELDS).optional(),
    sortOrder: z.enum(SORT_ORDERS).optional(),
    limit: z.number().int().min(1).max(50).optional(),
    offset: z.number().int().min(0).optional(),
  })
  .strict();

export function createGetAllTasksTool(service: TaskService, context: UserContext) {
  return tool({
    description: "List tasks with optional status, priority, due-date range, text search, sorting, and bounded pagination.",
    inputSchema: getAllTasksToolSchema,
    execute: async (input) => {
      try {
        const page = await service.list(input, context);
        return toolOk(page);
      } catch (error) {
        return toToolFailure(error);
      }
    },
  });
}
