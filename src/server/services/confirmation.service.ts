import type { DeletionRequestHandler } from "@/server/agent/tools/delete-task.tool";
import type {
  FieldDiffItem,
  PendingActionDTO,
} from "@/server/domain/confirmations/confirmation";
import {
  AppError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/server/domain/shared/errors";
import type { TaskDTO, UserContext } from "@/server/domain/tasks/task";
import {
  pendingActionRepository,
  type PendingActionRepository,
} from "@/server/repositories/pending-action.repository";
import { taskService as defaultTaskService, type TaskService } from "@/server/services/task.service";
import { confirmationIdSchema } from "@/server/validation/confirmation.schemas";
import {
  taskIdSchema,
  updateTaskSchema,
  type UpdateTaskInput,
} from "@/server/validation/task.schemas";

export const DEFAULT_CONFIRMATION_TTL_MS = 10 * 60 * 1000;

export interface PendingConfirmationResponse {
  confirmationId?: string;
  actionType: "DELETE_TASK" | "UPDATE_TASK" | "COMPLETE_TASK";
  taskId: string;
  taskTitle: string;
  changes?: FieldDiffItem[];
  status: "AWAITING_CONFIRMATION";
  expiresAt?: string;
  message: string;
}

export interface ActionConfirmationHandler extends DeletionRequestHandler {
  requestTaskUpdate(
    taskId: string,
    patch: UpdateTaskInput,
    context: UserContext,
  ): Promise<PendingConfirmationResponse>;
  requestTaskCompletion(
    taskId: string,
    context: UserContext,
  ): Promise<PendingConfirmationResponse>;
}

function formatValidationErrors(issues: { path: (string | number)[]; message: string }[]): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  for (const issue of issues) {
    const key = issue.path.join(".") || "_root";
    if (!details[key]) details[key] = [];
    details[key].push(issue.message);
  }
  return details;
}

export function buildTaskUpdateDiff(
  existing: TaskDTO,
  patch: {
    title?: string;
    description?: string | null;
    dueDate?: Date | null;
    priority?: TaskDTO["priority"];
    completed?: boolean;
  },
): FieldDiffItem[] {
  const changes: FieldDiffItem[] = [];
  if (patch.title !== undefined && patch.title !== existing.title) {
    changes.push({
      field: "title",
      label: "Title",
      before: existing.title,
      after: patch.title,
    });
  }
  if (patch.description !== undefined && patch.description !== existing.description) {
    changes.push({
      field: "description",
      label: "Notes",
      before: existing.description,
      after: patch.description,
    });
  }
  if (patch.dueDate !== undefined) {
    const nextDue = patch.dueDate ? patch.dueDate.toISOString() : null;
    if (nextDue !== existing.dueDate) {
      changes.push({
        field: "dueDate",
        label: "Due date",
        before: existing.dueDate,
        after: nextDue,
      });
    }
  }
  if (patch.priority !== undefined && patch.priority !== existing.priority) {
    changes.push({
      field: "priority",
      label: "Priority",
      before: existing.priority,
      after: patch.priority,
    });
  }
  if (patch.completed !== undefined && patch.completed !== existing.completed) {
    changes.push({
      field: "completed",
      label: "Status",
      before: existing.completed ? "Completed" : "Pending",
      after: patch.completed ? "Completed" : "Pending",
    });
  }
  return changes;
}

export class ConfirmationService implements ActionConfirmationHandler {
  constructor(
    private readonly repository: PendingActionRepository,
    private readonly taskService: TaskService,
    private readonly ttlMs: number = DEFAULT_CONFIRMATION_TTL_MS,
  ) {}

  async requestTaskDeletion(taskId: string, context: UserContext) {
    const task = await this.taskService.getById(taskId, context);
    const expiresAt = new Date(Date.now() + this.ttlMs);
    const pending = await this.repository.createPendingDeletion(
      context.userId,
      task.id,
      expiresAt,
    );

    return {
      confirmationId: pending.id,
      actionType: "DELETE_TASK" as const,
      taskId: task.id,
      taskTitle: task.title,
      status: "AWAITING_CONFIRMATION" as const,
      expiresAt: pending.expiresAt,
      message: `Confirmation required to delete "${task.title}". The task has NOT been deleted yet.`,
    };
  }

  async requestTaskUpdate(
    taskId: string,
    rawPatch: UpdateTaskInput,
    context: UserContext,
  ): Promise<PendingConfirmationResponse> {
    const parsedId = taskIdSchema.safeParse(taskId);
    if (!parsedId.success) {
      throw new ValidationError("Invalid task id format.");
    }

    const parsedPatch = updateTaskSchema.safeParse(rawPatch);
    if (!parsedPatch.success) {
      throw new ValidationError(
        "The task update data contains invalid fields.",
        formatValidationErrors(parsedPatch.error.issues),
      );
    }

    const task = await this.taskService.getById(parsedId.data, context);
    const changes = buildTaskUpdateDiff(task, parsedPatch.data);
    const expiresAt = new Date(Date.now() + this.ttlMs);

    const serializedPatch: Record<string, unknown> = {};
    if (parsedPatch.data.title !== undefined) serializedPatch.title = parsedPatch.data.title;
    if (parsedPatch.data.description !== undefined) {
      serializedPatch.description = parsedPatch.data.description;
    }
    if (parsedPatch.data.dueDate !== undefined) {
      serializedPatch.dueDate = parsedPatch.data.dueDate
        ? parsedPatch.data.dueDate.toISOString()
        : null;
    }
    if (parsedPatch.data.priority !== undefined) {
      serializedPatch.priority = parsedPatch.data.priority;
    }
    if (parsedPatch.data.completed !== undefined) {
      serializedPatch.completed = parsedPatch.data.completed;
    }

    const pending = await this.repository.createPendingAction(
      context.userId,
      "UPDATE_TASK",
      task.id,
      expiresAt,
      {
        patch: serializedPatch,
        taskTitle: task.title,
        changes,
      },
    );

    return {
      confirmationId: pending.id,
      actionType: "UPDATE_TASK",
      taskId: task.id,
      taskTitle: task.title,
      changes,
      status: "AWAITING_CONFIRMATION",
      expiresAt: pending.expiresAt,
      message: `Preview ready to update "${task.title}". Confirm in the UI to apply changes. The task has NOT been updated yet.`,
    };
  }

  async requestTaskCompletion(
    taskId: string,
    context: UserContext,
  ): Promise<PendingConfirmationResponse> {
    const task = await this.taskService.getById(taskId, context);
    const changes: FieldDiffItem[] = [
      {
        field: "completed",
        label: "Status",
        before: task.completed ? "Completed" : "Pending",
        after: "Completed",
      },
    ];
    const expiresAt = new Date(Date.now() + this.ttlMs);

    const pending = await this.repository.createPendingAction(
      context.userId,
      "COMPLETE_TASK",
      task.id,
      expiresAt,
      {
        taskTitle: task.title,
        changes,
      },
    );

    return {
      confirmationId: pending.id,
      actionType: "COMPLETE_TASK",
      taskId: task.id,
      taskTitle: task.title,
      changes,
      status: "AWAITING_CONFIRMATION",
      expiresAt: pending.expiresAt,
      message: `Preview ready to mark "${task.title}" as completed. Confirm in the UI to apply. The task has NOT been updated yet.`,
    };
  }

  async confirm(
    confirmationId: string,
    context: UserContext,
    now: Date = new Date(),
  ): Promise<PendingActionDTO> {
    const parsed = confirmationIdSchema.safeParse(confirmationId);
    if (!parsed.success) {
      throw new ValidationError("Invalid confirmation id format.");
    }

    const result = await this.repository.confirmAndExecuteAtomically(
      context.userId,
      parsed.data,
      now,
    );

    switch (result.outcome) {
      case "EXECUTED":
        return result.action;
      case "NOT_FOUND":
        throw new NotFoundError("Pending confirmation not found.");
      case "TASK_NOT_FOUND":
        throw new NotFoundError("Target task no longer exists.");
      case "EXPIRED":
        throw new AppError("CONFIRMATION_EXPIRED", "This confirmation has expired.", 410);
      case "ALREADY_CONSUMED":
        throw new ConflictError("This confirmation has already been used or cancelled.");
    }
  }

  async cancel(
    confirmationId: string,
    context: UserContext,
    now: Date = new Date(),
  ): Promise<PendingActionDTO> {
    const parsed = confirmationIdSchema.safeParse(confirmationId);
    if (!parsed.success) {
      throw new ValidationError("Invalid confirmation id format.");
    }

    const result = await this.repository.cancel(context.userId, parsed.data, now);
    switch (result.outcome) {
      case "CANCELLED":
        return result.action;
      case "NOT_FOUND":
        throw new NotFoundError("Pending confirmation not found.");
      case "ALREADY_CONSUMED":
        throw new ConflictError("This confirmation has already been used or cancelled.");
    }
  }
}

export const confirmationService = new ConfirmationService(
  pendingActionRepository,
  defaultTaskService,
);
