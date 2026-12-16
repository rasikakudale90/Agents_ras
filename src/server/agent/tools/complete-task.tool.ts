import { tool } from "ai";
import { z } from "zod";
import type { UserContext } from "@/server/domain/tasks/task";
import type { TaskService } from "@/server/services/task.service";
import { toToolFailure, toolOk } from "./tool-result";

const completeTaskToolSchema = z
  .object({
    id: z.string().uuid(),
  })
  .strict();

export function createCompleteTaskTool(service: TaskService, context: UserContext) {
  return tool({
    description: "Mark a task as completed by its UUID. Idempotent.",
    inputSchema: completeTaskToolSchema,
    execute: async ({ id }) => {
      try {
        const completed = await service.complete(id, context);
        return toolOk(completed);
      } catch (error) {
        return toToolFailure(error);
      }
    },
  });
}
