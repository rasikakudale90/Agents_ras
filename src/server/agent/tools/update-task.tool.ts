import { tool } from "ai";
import { z } from "zod";
import { TASK_PRIORITIES, type UserContext } from "@/server/domain/tasks/task";
import type { TaskService } from "@/server/services/task.service";
import { toToolFailure, toolOk } from "./tool-result";

const updateTaskToolSchema = z
  .object({
    id: z.string().uuid(),
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    dueDate: z
      .string()
      .trim()
      .min(1)
      .nullable()
      .optional()
      .describe(
        "Full ISO 8601 timestamp with local time and timezone offset, e.g. 2026-12-16T20:00:00+05:30.",
      ),
    priority: z.enum(TASK_PRIORITIES).optional(),
    completed: z.boolean().optional(),
  })
  .strict();

export function createUpdateTaskTool(service: TaskService, context: UserContext) {
  return tool({
    description: "Partially update an existing task by UUID. At least one field to update must be provided.",
    inputSchema: updateTaskToolSchema,
    execute: async ({ id, ...patch }) => {
      try {
        const updated = await service.update(id, patch, context);
        return toolOk(updated);
      } catch (error) {
        return toToolFailure(error);
      }
    },
  });
}
