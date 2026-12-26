import type { UserContext } from "@/server/domain/tasks/task";
import type { ActionConfirmationHandler } from "@/server/services/confirmation.service";
import { taskService as defaultTaskService, type TaskService } from "@/server/services/task.service";
import { createCompleteTaskTool } from "./complete-task.tool";
import { createCreateTaskTool } from "./create-task.tool";
import { createDeleteTaskTool, type DeletionRequestHandler } from "./delete-task.tool";
import { createGetAllTasksTool } from "./get-all-tasks.tool";
import { createGetPendingTasksTool } from "./get-pending-tasks.tool";
import { createGetTaskByIdTool } from "./get-task-by-id.tool";
import { createUpdateTaskTool } from "./update-task.tool";

export const APPROVED_V1_TOOL_NAMES = [
  "createTask",
  "getAllTasks",
  "getTaskById",
  "updateTask",
  "deleteTask",
  "completeTask",
  "getPendingTasks",
] as const;

export interface CreateTaskToolsOptions {
  readonly context: UserContext;
  readonly taskService?: TaskService;
  readonly deletionHandler?: DeletionRequestHandler;
  readonly confirmationHandler?: ActionConfirmationHandler;
  readonly onToolDuration?: (toolCallId: string, durationMs: number) => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function withDurationTracking<T extends { execute?: (input: any, options: any) => any }>(
  toolDef: T,
  onToolDuration?: (toolCallId: string, durationMs: number) => void,
): T {
  if (!onToolDuration || !toolDef.execute) {
    return toolDef;
  }
  const originalExecute = toolDef.execute;
  return {
    ...toolDef,
    execute: (async (input: unknown, options: { toolCallId: string }) => {
      const start = performance.now();
      try {
        return await originalExecute(input, options);
      } finally {
        onToolDuration(options.toolCallId, Math.max(0, Math.round(performance.now() - start)));
      }
    }) as T["execute"],
  };
}

/**
 * Builds the exact 7 approved V1 task tools bound to trusted server UserContext.
 */
export function createTaskTools(options: CreateTaskToolsOptions) {
  const service = options.taskService ?? defaultTaskService;
  const confirmationHandler = options.confirmationHandler;
  const deletionHandler = options.deletionHandler ?? confirmationHandler;

  return {
    createTask: withDurationTracking(createCreateTaskTool(service, options.context), options.onToolDuration),
    getAllTasks: withDurationTracking(createGetAllTasksTool(service, options.context), options.onToolDuration),
    getTaskById: withDurationTracking(createGetTaskByIdTool(service, options.context), options.onToolDuration),
    updateTask: withDurationTracking(
      createUpdateTaskTool(service, options.context, confirmationHandler),
      options.onToolDuration,
    ),
    deleteTask: withDurationTracking(
      createDeleteTaskTool(service, options.context, deletionHandler),
      options.onToolDuration,
    ),
    completeTask: withDurationTracking(
      createCompleteTaskTool(service, options.context, confirmationHandler),
      options.onToolDuration,
    ),
    getPendingTasks: withDurationTracking(createGetPendingTasksTool(service, options.context), options.onToolDuration),
  };
}
