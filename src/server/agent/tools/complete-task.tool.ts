import { tool } from "ai";
import { z } from "zod";
import type { UserContext } from "@/server/domain/tasks/task";
import type { ActionConfirmationHandler } from "@/server/services/confirmation.service";
import type { TaskService } from "@/server/services/task.service";
import { toToolFailure, toolOk } from "./tool-result";

const completeTaskToolSchema = z
  .object({
    id: z.string().uuid(),
  })
  .strict();

export function createCompleteTaskTool(
  service: TaskService,
  context: UserContext,
  confirmationHandler?: ActionConfirmationHandler,
) {
  return tool({
    description:
      "Prepare a pre-commit preview to mark a task as completed by its UUID. Creates a pending confirmation so the user can review before applying.",
    inputSchema: completeTaskToolSchema,
    execute: async ({ id }) => {
      try {
        if (confirmationHandler) {
          const pending = await confirmationHandler.requestTaskCompletion(id, context);
          return toolOk(pending);
        }

        const task = await service.getById(id, context);
        return toolOk({
          actionType: "COMPLETE_TASK" as const,
          taskId: task.id,
          taskTitle: task.title,
          changes: [
            {
              field: "completed" as const,
              label: "Status",
              before: task.completed ? "Completed" : "Pending",
              after: "Completed",
            },
          ],
          status: "AWAITING_CONFIRMATION" as const,
          message:
            "Task completion requires explicit user confirmation. The task has NOT been updated yet.",
        });
      } catch (error) {
        return toToolFailure(error);
      }
    },
  });
}
