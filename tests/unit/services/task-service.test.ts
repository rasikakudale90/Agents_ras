import { describe, expect, it, vi } from "vitest";
import { NotFoundError, ValidationError } from "@/server/domain/shared/errors";
import type { TaskDTO, TaskPage, UserContext } from "@/server/domain/tasks/task";
import type { TaskRepository } from "@/server/repositories/task.repository";
import { TaskService } from "@/server/services/task.service";

const USER_A: UserContext = { userId: "00000000-0000-4000-8000-000000000001" };
const TASK_ID = "11111111-1111-4000-8000-111111111111";

function makeTask(overrides: Partial<TaskDTO> = {}): TaskDTO {
  return {
    id: TASK_ID,
    title: "Test task",
    description: null,
    dueDate: null,
    priority: "MEDIUM",
    completed: false,
    createdAt: "2026-12-15T12:00:00.000Z",
    updatedAt: "2026-12-15T12:00:00.000Z",
    ...overrides,
  };
}

function createMockRepo(): TaskRepository {
  return {
    create: vi.fn(),
    list: vi.fn(),
    getById: vi.fn(),
    update: vi.fn(),
    complete: vi.fn(),
    delete: vi.fn(),
    getPending: vi.fn(),
  };
}

describe("TaskService", () => {
  it("creates a task scoped to trusted user context", async () => {
    const repo = createMockRepo();
    const expected = makeTask({ title: "Buy milk", priority: "HIGH" });
    vi.mocked(repo.create).mockResolvedValueOnce(expected);

    const service = new TaskService(repo);
    const created = await service.create({ title: " Buy milk ", priority: "HIGH" }, USER_A);

    expect(created).toEqual(expected);
    expect(repo.create).toHaveBeenCalledWith(
      USER_A.userId,
      expect.objectContaining({ title: "Buy milk", priority: "HIGH" }),
    );
  });

  it("throws ValidationError with field details on invalid create input", async () => {
    const repo = createMockRepo();
    const service = new TaskService(repo);

    await expect(service.create({ title: "" }, USER_A)).rejects.toBeInstanceOf(ValidationError);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("throws ValidationError on invalid task id and NotFoundError when missing", async () => {
    const repo = createMockRepo();
    vi.mocked(repo.getById).mockResolvedValueOnce(null);
    const service = new TaskService(repo);

    await expect(service.getById("not-a-uuid", USER_A)).rejects.toBeInstanceOf(ValidationError);
    await expect(service.getById(TASK_ID, USER_A)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("updates a task and rejects empty patch", async () => {
    const repo = createMockRepo();
    const updatedTask = makeTask({ title: "Updated" });
    vi.mocked(repo.update).mockResolvedValueOnce(updatedTask);
    const service = new TaskService(repo);

    await expect(service.update(TASK_ID, {}, USER_A)).rejects.toBeInstanceOf(ValidationError);

    const result = await service.update(TASK_ID, { title: "Updated" }, USER_A);
    expect(result.title).toBe("Updated");
    expect(repo.update).toHaveBeenCalledWith(USER_A.userId, TASK_ID, { title: "Updated" });
  });

  it("completes a task idempotently and throws NotFoundError if absent", async () => {
    const repo = createMockRepo();
    const completedTask = makeTask({ completed: true });
    vi.mocked(repo.complete).mockResolvedValueOnce(completedTask).mockResolvedValueOnce(null);
    const service = new TaskService(repo);

    const first = await service.complete(TASK_ID, USER_A);
    expect(first.completed).toBe(true);

    await expect(service.complete(TASK_ID, USER_A)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("lists tasks and pending tasks with bounded defaults", async () => {
    const repo = createMockRepo();
    const page: TaskPage = {
      items: [makeTask()],
      total: 1,
      limit: 20,
      offset: 0,
      hasMore: false,
    };
    vi.mocked(repo.list).mockResolvedValueOnce(page);
    vi.mocked(repo.getPending).mockResolvedValueOnce([makeTask()]);

    const service = new TaskService(repo);
    const listResult = await service.list({}, USER_A);
    const pendingResult = await service.getPending({}, USER_A);

    expect(listResult.items).toHaveLength(1);
    expect(pendingResult).toHaveLength(1);
    expect(repo.getPending).toHaveBeenCalledWith(USER_A.userId, 20);
  });

  it("deletes a task and throws NotFoundError when missing", async () => {
    const repo = createMockRepo();
    vi.mocked(repo.delete).mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    const service = new TaskService(repo);

    await expect(service.delete(TASK_ID, USER_A)).resolves.toBeUndefined();
    await expect(service.delete(TASK_ID, USER_A)).rejects.toBeInstanceOf(NotFoundError);
  });
});
