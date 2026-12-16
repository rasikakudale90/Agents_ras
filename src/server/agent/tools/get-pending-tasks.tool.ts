import { tool } from "ai";
import { z } from "zod";
import type { UserContext } from "@/server/domain/tasks/task";
import type { TaskService } from "@/server/services/task.service";
import { toToolFailure, toolOk } from "./tool-result";

const getPendingTasksToolSchema = z
  .object({
    limit: z.number().int().min(1).max(50).optional(),
  })
  .strict();

export function createGetPendingTasksTool(service: TaskService, context: UserContext) {
  return tool({
    description: "Retrieve incomplete (pending) tasks for the user, bounded by limit.",
    inputSchema: getPendingTasksToolSchema,
    execute: async (input) => {
      try {
        const tasks = await service.getPending(input, context);
        return toolOk(tasks);
      } catch (error) {
        return toToolFailure(error);
      }
    },
  });
}
