import { describe, expect, it, vi } from "vitest";
import type {
  AtomicConfirmOutcome,
  CancelOutcome,
  PendingActionDTO,
} from "@/server/domain/confirmations/confirmation";
import { AppError, ConflictError, NotFoundError } from "@/server/domain/shared/errors";
import type { TaskDTO, UserContext } from "@/server/domain/tasks/task";
import type { PendingActionRepository } from "@/server/repositories/pending-action.repository";
import type { TaskRepository } from "@/server/repositories/task.repository";
import { ConfirmationService } from "@/server/services/confirmation.service";
import { TaskService } from "@/server/services/task.service";

const USER_A: UserContext = { userId: "00000000-0000-4000-8000-000000000001" };
const USER_B: UserContext = { userId: "00000000-0000-4000-8000-000000000002" };
const TASK_ID = "11111111-1111-4000-8000-111111111111";
const CONF_ID = "44444444-4444-4000-8000-444444444444";

function makeTask(): TaskDTO {
  return {
    id: TASK_ID,
    title: "Old draft",
    description: null,
    dueDate: null,
    priority: "LOW",
    completed: false,
    createdAt: "2026-12-15T12:00:00.000Z",
    updatedAt: "2026-12-15T12:00:00.000Z",
  };
}

function makeInMemoryPendingRepo() {
  const store = new Map<string, { userId: string; dto: PendingActionDTO }>();

  const repo: PendingActionRepository = {
    async createPendingDeletion(userId, taskId, expiresAt) {
      return this.createPendingAction(userId, "DELETE_TASK", taskId, expiresAt, null);
    },
    async createPendingAction(userId, actionType, taskId, expiresAt, payload = null) {
      const dto: PendingActionDTO = {
        id: CONF_ID,
        actionType,
        resourceId: taskId,
        payload,
        status: "AWAITING_CONFIRMATION",
        expiresAt: expiresAt.toISOString(),
        consumedAt: null,
        createdAt: new Date().toISOString(),
      };
      store.set(CONF_ID, { userId, dto });
      return dto;
    },
    async getById(userId, id) {
      const entry = store.get(id);
      return entry && entry.userId === userId ? entry.dto : null;
    },
    async confirmAndDeleteAtomically(userId, id, now): Promise<AtomicConfirmOutcome> {
      return this.confirmAndExecuteAtomically(userId, id, now);
    },
    async confirmAndExecuteAtomically(userId, id, now): Promise<AtomicConfirmOutcome> {
      const entry = store.get(id);
      if (!entry || entry.userId !== userId) return { outcome: "NOT_FOUND" };
      if (entry.dto.status !== "AWAITING_CONFIRMATION" || entry.dto.consumedAt !== null) {
        return { outcome: "ALREADY_CONSUMED" };
      }
      if (new Date(entry.dto.expiresAt).getTime() <= now.getTime()) {
        entry.dto = { ...entry.dto, status: "EXPIRED" };
        return { outcome: "EXPIRED" };
      }
      entry.dto = { ...entry.dto, status: "EXECUTED", consumedAt: now.toISOString() };
      return { outcome: "EXECUTED", action: entry.dto };
    },
    async cancel(userId, id, now): Promise<CancelOutcome> {
      const entry = store.get(id);
      if (!entry || entry.userId !== userId) return { outcome: "NOT_FOUND" };
      if (entry.dto.status !== "AWAITING_CONFIRMATION" || entry.dto.consumedAt !== null) {
        return { outcome: "ALREADY_CONSUMED" };
      }
      entry.dto = { ...entry.dto, status: "CANCELLED", consumedAt: now.toISOString() };
      return { outcome: "CANCELLED", action: entry.dto };
    },
  };
  return repo;
}

function createMockTaskRepo(): TaskRepository {
  return {
    create: vi.fn(),
    list: vi.fn(),
    getById: vi.fn().mockResolvedValue(makeTask()),
    update: vi.fn(),
    complete: vi.fn(),
    delete: vi.fn(),
    getPending: vi.fn(),
  };
}

describe("ConfirmationService (Safety & Concurrency)", () => {
  it("requestTaskDeletion creates pending confirmation and NEVER deletes task", async () => {
    const taskRepo = createMockTaskRepo();
    const taskService = new TaskService(taskRepo);
    const pendingRepo = makeInMemoryPendingRepo();
    const service = new ConfirmationService(pendingRepo, taskService);

    const pending = await service.requestTaskDeletion(TASK_ID, USER_A);
    expect(pending.status).toBe("AWAITING_CONFIRMATION");
    expect(pending.confirmationId).toBe(CONF_ID);
    expect(taskRepo.delete).not.toHaveBeenCalled();
  });

  it("executes exactly once under concurrent confirm race and rejects replay", async () => {
    const taskRepo = createMockTaskRepo();
    const service = new ConfirmationService(makeInMemoryPendingRepo(), new TaskService(taskRepo));
    await service.requestTaskDeletion(TASK_ID, USER_A);

    const [r1, r2] = await Promise.allSettled([
      service.confirm(CONF_ID, USER_A),
      service.confirm(CONF_ID, USER_A),
    ]);

    const fulfilled = [r1, r2].filter((r) => r.status === "fulfilled");
    const rejected = [r1, r2].filter((r) => r.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(ConflictError);

    // Subsequent replay also rejected
    await expect(service.confirm(CONF_ID, USER_A)).rejects.toBeInstanceOf(ConflictError);
  });

  it("rejects expired, cancelled, and cross-user confirmations", async () => {
    const taskRepo = createMockTaskRepo();
    const service = new ConfirmationService(makeInMemoryPendingRepo(), new TaskService(taskRepo), 1000);
    await service.requestTaskDeletion(TASK_ID, USER_A);

    // Cross-user rejected as NotFoundError
    await expect(service.confirm(CONF_ID, USER_B)).rejects.toBeInstanceOf(NotFoundError);

    // Cancel prevents future confirm
    const cancelled = await service.cancel(CONF_ID, USER_A);
    expect(cancelled.status).toBe("CANCELLED");
    await expect(service.confirm(CONF_ID, USER_A)).rejects.toBeInstanceOf(ConflictError);

    // Expired confirmation throws 410 CONFIRMATION_EXPIRED
    const service2 = new ConfirmationService(makeInMemoryPendingRepo(), new TaskService(taskRepo), 1000);
    await service2.requestTaskDeletion(TASK_ID, USER_A);
    const future = new Date(Date.now() + 60_000);
    await expect(service2.confirm(CONF_ID, USER_A, future)).rejects.toMatchObject({
      code: "CONFIRMATION_EXPIRED",
      statusCode: 410,
    } satisfies Partial<AppError>);
  });

  it("requestTaskUpdate and requestTaskCompletion build diff previews and execute only on confirm", async () => {
    const taskRepo = createMockTaskRepo();
    const taskService = new TaskService(taskRepo);
    const service = new ConfirmationService(makeInMemoryPendingRepo(), taskService);

    const updatePreview = await service.requestTaskUpdate(
      TASK_ID,
      { priority: "HIGH", title: "Updated draft" },
      USER_A,
    );
    expect(updatePreview.actionType).toBe("UPDATE_TASK");
    expect(updatePreview.status).toBe("AWAITING_CONFIRMATION");
    expect(updatePreview.changes).toEqual([
      { field: "title", label: "Title", before: "Old draft", after: "Updated draft" },
      { field: "priority", label: "Priority", before: "LOW", after: "HIGH" },
    ]);
    expect(taskRepo.update).not.toHaveBeenCalled();

    const executedUpdate = await service.confirm(CONF_ID, USER_A);
    expect(executedUpdate.status).toBe("EXECUTED");
    expect(executedUpdate.actionType).toBe("UPDATE_TASK");

    const serviceComplete = new ConfirmationService(makeInMemoryPendingRepo(), taskService);
    const completePreview = await serviceComplete.requestTaskCompletion(TASK_ID, USER_A);
    expect(completePreview.actionType).toBe("COMPLETE_TASK");
    expect(completePreview.changes).toEqual([
      { field: "completed", label: "Status", before: "Pending", after: "Completed" },
    ]);
    expect(taskRepo.complete).not.toHaveBeenCalled();
  });
});
