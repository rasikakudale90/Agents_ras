import { tool } from "ai";
import { z } from "zod";
import type { UserContext } from "@/server/domain/tasks/task";
import type { TaskService } from "@/server/services/task.service";
import { toToolFailure, toolOk } from "./tool-result";

const getTaskByIdToolSchema = z
  .object({
    id: z.string().uuid(),
  })
  .strict();

export function createGetTaskByIdTool(service: TaskService, context: UserContext) {
  return tool({
    description: "Retrieve a single task by its UUID.",
    inputSchema: getTaskByIdToolSchema,
    execute: async ({ id }) => {
      try {
        const task = await service.getById(id, context);
        return toolOk(task);
      } catch (error) {
        return toToolFailure(error);
      }
    },
  });
}
