import type { DeletionRequestHandler } from "@/server/agent/tools/delete-task.tool";
import type { PendingActionDTO } from "@/server/domain/confirmations/confirmation";
import {
  AppError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/server/domain/shared/errors";
import type { UserContext } from "@/server/domain/tasks/task";
import {
  pendingActionRepository,
  type PendingActionRepository,
} from "@/server/repositories/pending-action.repository";
import { taskService as defaultTaskService, type TaskService } from "@/server/services/task.service";
import { confirmationIdSchema } from "@/server/validation/confirmation.schemas";

export const DEFAULT_CONFIRMATION_TTL_MS = 10 * 60 * 1000;

export class ConfirmationService implements DeletionRequestHandler {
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
      taskId: task.id,
      taskTitle: task.title,
      status: "AWAITING_CONFIRMATION" as const,
      expiresAt: pending.expiresAt,
      message: `Confirmation required to delete "${task.title}". The task has NOT been deleted yet.`,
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

    const result = await this.repository.confirmAndDeleteAtomically(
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
