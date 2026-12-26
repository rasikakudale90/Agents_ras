import { tool } from "ai";
import { z } from "zod";
import { ValidationError } from "@/server/domain/shared/errors";
import { TASK_PRIORITIES, type UserContext } from "@/server/domain/tasks/task";
import {
  buildTaskUpdateDiff,
  type ActionConfirmationHandler,
} from "@/server/services/confirmation.service";
import type { TaskService } from "@/server/services/task.service";
import { updateTaskSchema } from "@/server/validation/task.schemas";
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

export function createUpdateTaskTool(
  service: TaskService,
  context: UserContext,
  confirmationHandler?: ActionConfirmationHandler,
) {
  return tool({
    description:
      "Prepare a pre-commit preview to partially update an existing task by UUID. Creates a pending confirmation so the user can review the changes before applying.",
    inputSchema: updateTaskToolSchema,
    execute: async ({ id, ...patch }) => {
      try {
        if (confirmationHandler) {
          const pending = await confirmationHandler.requestTaskUpdate(id, patch, context);
          return toolOk(pending);
        }

        const parsedPatch = updateTaskSchema.safeParse(patch);
        if (!parsedPatch.success) {
          throw new ValidationError("The task update data contains invalid fields.");
        }
        const task = await service.getById(id, context);
        const changes = buildTaskUpdateDiff(task, parsedPatch.data);

        return toolOk({
          actionType: "UPDATE_TASK" as const,
          taskId: task.id,
          taskTitle: task.title,
          changes,
          status: "AWAITING_CONFIRMATION" as const,
          message:
            "Task update requires explicit user confirmation. The task has NOT been updated yet.",
        });
      } catch (error) {
        return toToolFailure(error);
      }
    },
  });
}
