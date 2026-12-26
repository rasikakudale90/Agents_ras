import { describe, expect, it, vi } from "vitest";
import { APPROVED_V1_TOOL_NAMES, createTaskTools } from "@/server/agent/tools";
import type { TaskDTO, TaskPage, UserContext } from "@/server/domain/tasks/task";
import type { TaskRepository } from "@/server/repositories/task.repository";
import { TaskService } from "@/server/services/task.service";

const USER_CTX: UserContext = { userId: "00000000-0000-4000-8000-000000000001" };
const TASK_ID = "11111111-1111-4000-8000-111111111111";

function makeTask(overrides: Partial<TaskDTO> = {}): TaskDTO {
  return {
    id: TASK_ID,
    title: "Draft report",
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

describe("Approved V1 Task Tools", () => {
  it("exposes exactly the 7 approved tools", () => {
    const repo = createMockRepo();
    const service = new TaskService(repo);
    const tools = createTaskTools({ context: USER_CTX, taskService: service });

    expect(Object.keys(tools).sort()).toEqual([...APPROVED_V1_TOOL_NAMES].sort());
  });

  it("executes createTask, getAllTasks, getTaskById, getPendingTasks via TaskService and prepares previews for updateTask & completeTask", async () => {
    const repo = createMockRepo();
    const task = makeTask();
    const page: TaskPage = { items: [task], total: 1, limit: 20, offset: 0, hasMore: false };

    vi.mocked(repo.create).mockResolvedValueOnce(task);
    vi.mocked(repo.list).mockResolvedValueOnce(page);
    vi.mocked(repo.getById).mockResolvedValue(task);
    vi.mocked(repo.getPending).mockResolvedValueOnce([task]);

    const service = new TaskService(repo);
    const tools = createTaskTools({ context: USER_CTX, taskService: service });
    const execOpts = { toolCallId: "tc-1", messages: [] } as never;

    const created = await tools.createTask.execute!({ title: "Draft report" }, execOpts);
    expect(created).toEqual({ ok: true, data: task });

    const listed = await tools.getAllTasks.execute!({ status: "pending" }, execOpts);
    expect(listed).toEqual({ ok: true, data: page });

    const fetched = await tools.getTaskById.execute!({ id: TASK_ID }, execOpts);
    expect(fetched).toEqual({ ok: true, data: task });

    const updated = await tools.updateTask.execute!({ id: TASK_ID, priority: "HIGH" }, execOpts);
    expect(updated).toMatchObject({
      ok: true,
      data: {
        actionType: "UPDATE_TASK",
        taskId: TASK_ID,
        status: "AWAITING_CONFIRMATION",
        changes: [{ field: "priority", label: "Priority", before: "MEDIUM", after: "HIGH" }],
      },
    });
    expect(repo.update).not.toHaveBeenCalled();

    const completed = await tools.completeTask.execute!({ id: TASK_ID }, execOpts);
    expect(completed).toMatchObject({
      ok: true,
      data: {
        actionType: "COMPLETE_TASK",
        taskId: TASK_ID,
        status: "AWAITING_CONFIRMATION",
        changes: [{ field: "completed", label: "Status", before: "Pending", after: "Completed" }],
      },
    });
    expect(repo.complete).not.toHaveBeenCalled();

    const pending = await tools.getPendingTasks.execute!({ limit: 10 }, execOpts);
    expect(pending).toEqual({ ok: true, data: [task] });
  });

  it("returns sanitized ToolFailure envelope when task is missing or update patch is empty", async () => {
    const repo = createMockRepo();
    vi.mocked(repo.getById).mockResolvedValueOnce(null);

    const service = new TaskService(repo);
    const tools = createTaskTools({ context: USER_CTX, taskService: service });
    const execOpts = { toolCallId: "tc-err", messages: [] } as never;

    const notFound = await tools.getTaskById.execute!({ id: TASK_ID }, execOpts);
    expect(notFound).toEqual({
      ok: false,
      error: {
        code: "NOT_FOUND",
        message: "Task not found.",
        retryable: false,
      },
    });

    const emptyUpdate = await tools.updateTask.execute!({ id: TASK_ID }, execOpts);
    expect(emptyUpdate).toMatchObject({
      ok: false,
      error: { code: "VALIDATION_ERROR" },
    });
  });

  it("deleteTask NEVER calls repository.delete and returns AWAITING_CONFIRMATION", async () => {
    const repo = createMockRepo();
    vi.mocked(repo.getById).mockResolvedValueOnce(makeTask());

    const service = new TaskService(repo);
    const tools = createTaskTools({ context: USER_CTX, taskService: service });

    const result = await tools.deleteTask.execute!(
      { id: TASK_ID },
      { toolCallId: "tc-del", messages: [] } as never,
    );

    expect(repo.delete).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      ok: true,
      data: {
        taskId: TASK_ID,
        status: "AWAITING_CONFIRMATION",
      },
    });
  });
});
