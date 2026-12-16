import { tool } from "ai";
import { z } from "zod";
import type { UserContext } from "@/server/domain/tasks/task";
import type { TaskService } from "@/server/services/task.service";
import { toToolFailure, toolOk } from "./tool-result";

const deleteTaskToolSchema = z
  .object({
    id: z.string().uuid(),
  })
  .strict();

export interface DeletionRequestHandler {
  requestTaskDeletion(taskId: string, context: UserContext): Promise<{
    confirmationId?: string;
    taskId: string;
    taskTitle: string;
    status: "AWAITING_CONFIRMATION";
    expiresAt?: string;
    message: string;
  }>;
}

/**
 * Agent deleteTask tool MUST NEVER delete a task directly.
 * It verifies task existence / creates a pending confirmation and returns AWAITING_CONFIRMATION.
 */
export function createDeleteTaskTool(
  service: TaskService,
  context: UserContext,
  deletionHandler?: DeletionRequestHandler,
) {
  return tool({
    description:
      "Request deletion of a task by UUID. This NEVER deletes immediately; it creates a pending confirmation that the user must explicitly confirm.",
    inputSchema: deleteTaskToolSchema,
    execute: async ({ id }) => {
      try {
        if (deletionHandler) {
          const pending = await deletionHandler.requestTaskDeletion(id, context);
          return toolOk(pending);
        }

        const task = await service.getById(id, context);
        return toolOk({
          taskId: task.id,
          taskTitle: task.title,
          status: "AWAITING_CONFIRMATION" as const,
          message:
            "Task deletion requires explicit user confirmation. The task has NOT been deleted yet.",
        });
      } catch (error) {
        return toToolFailure(error);
      }
    },
  });
}
