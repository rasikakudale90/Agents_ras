import { tool } from "ai";
import { z } from "zod";
import { TASK_PRIORITIES, type UserContext } from "@/server/domain/tasks/task";
import type { TaskService } from "@/server/services/task.service";
import { toToolFailure, toolOk } from "./tool-result";

const createTaskToolSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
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
  })
  .strict();

export function createCreateTaskTool(service: TaskService, context: UserContext) {
  return tool({
    description: "Create a new task for the user.",
    inputSchema: createTaskToolSchema,
    execute: async (input) => {
      try {
        const created = await service.create(input, context);
        return toolOk(created);
      } catch (error) {
        return toToolFailure(error);
      }
    },
  });
}
