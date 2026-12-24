import { describe, expect, it, vi } from "vitest";
import { GET as listTasks, POST as createTask } from "@/app/api/tasks/route";
import {
  DELETE as deleteTask,
  GET as getTaskById,
  PATCH as updateTask,
} from "@/app/api/tasks/[taskId]/route";
import { POST as completeTask } from "@/app/api/tasks/[taskId]/complete/route";
import type { TaskDTO, TaskPage } from "@/server/domain/tasks/task";
import { LOCAL_DEFAULT_USER_ID } from "@/server/identity/current-user";
import { taskRepository } from "@/server/repositories/task.repository";

vi.mock("@/server/identity/current-user", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/identity/current-user")>();
  return {
    ...actual,
    getCurrentUser: vi.fn(async () => ({ userId: actual.LOCAL_DEFAULT_USER_ID })),
  };
});

const TASK_ID = "11111111-1111-4000-8000-111111111111";

function makeTask(overrides: Partial<TaskDTO> = {}): TaskDTO {
  return {
    id: TASK_ID,
    title: "Write SRS tests",
    description: null,
    dueDate: null,
    priority: "MEDIUM",
    completed: false,
    createdAt: "2026-12-15T12:00:00.000Z",
    updatedAt: "2026-12-15T12:00:00.000Z",
    ...overrides,
  };
}

describe("Task REST API Route Handlers", () => {
  it("POST /api/tasks creates a task and returns 201", async () => {
    const created = makeTask({ title: "Buy groceries", priority: "HIGH" });
    const spy = vi.spyOn(taskRepository, "create").mockResolvedValueOnce(created);

    const req = new Request("http://localhost/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Buy groceries", priority: "HIGH" }),
    });

    const res = await createTask(req);
    const body = (await res.json()) as TaskDTO;

    expect(res.status).toBe(201);
    expect(body).toEqual(created);
    expect(spy).toHaveBeenCalledWith(
      LOCAL_DEFAULT_USER_ID,
      expect.objectContaining({ title: "Buy groceries", priority: "HIGH" }),
    );
  });

  it("POST /api/tasks returns 400 VALIDATION_ERROR on invalid JSON or invalid body", async () => {
    const badJsonReq = new Request("http://localhost/api/tasks", {
      method: "POST",
      body: "{bad-json",
    });
    const badJsonRes = await createTask(badJsonReq);
    expect(badJsonRes.status).toBe(400);

    const invalidBodyReq = new Request("http://localhost/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "" }),
    });
    const invalidBodyRes = await createTask(invalidBodyReq);
    const body = (await invalidBodyRes.json()) as { error: { code: string; details: unknown } };

    expect(invalidBodyRes.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details).toBeDefined();
  });

  it("GET /api/tasks parses query params and returns bounded TaskPage", async () => {
    const page: TaskPage = {
      items: [makeTask()],
      total: 1,
      limit: 10,
      offset: 0,
      hasMore: false,
    };
    const spy = vi.spyOn(taskRepository, "list").mockResolvedValueOnce(page);

    const req = new Request("http://localhost/api/tasks?status=pending&priority=HIGH&limit=10");
    const res = await listTasks(req);
    const body = (await res.json()) as TaskPage;

    expect(res.status).toBe(200);
    expect(body.items).toHaveLength(1);
    expect(spy).toHaveBeenCalledWith(
      LOCAL_DEFAULT_USER_ID,
      expect.objectContaining({ status: "pending", priority: "HIGH", limit: 10 }),
    );
  });

  it("GET /api/tasks/[taskId] returns 200 when found and 404 when absent", async () => {
    const task = makeTask();
    vi.spyOn(taskRepository, "getById").mockResolvedValueOnce(task).mockResolvedValueOnce(null);

    const okRes = await getTaskById(new Request("http://localhost/api/tasks/" + TASK_ID), {
      params: Promise.resolve({ taskId: TASK_ID }),
    });
    expect(okRes.status).toBe(200);

    const missingRes = await getTaskById(new Request("http://localhost/api/tasks/" + TASK_ID), {
      params: Promise.resolve({ taskId: TASK_ID }),
    });
    expect(missingRes.status).toBe(404);
  });

  it("PATCH /api/tasks/[taskId] updates partially and rejects empty patch", async () => {
    const updated = makeTask({ title: "Updated title" });
    vi.spyOn(taskRepository, "update").mockResolvedValueOnce(updated);

    const emptyRes = await updateTask(
      new Request("http://localhost/api/tasks/" + TASK_ID, {
        method: "PATCH",
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ taskId: TASK_ID }) },
    );
    expect(emptyRes.status).toBe(400);

    const okRes = await updateTask(
      new Request("http://localhost/api/tasks/" + TASK_ID, {
        method: "PATCH",
        body: JSON.stringify({ title: "Updated title" }),
      }),
      { params: Promise.resolve({ taskId: TASK_ID }) },
    );
    expect(okRes.status).toBe(200);
    expect(((await okRes.json()) as TaskDTO).title).toBe("Updated title");
  });

  it("POST /api/tasks/[taskId]/complete returns 200 and DELETE returns 204", async () => {
    vi.spyOn(taskRepository, "complete").mockResolvedValueOnce(makeTask({ completed: true }));
    vi.spyOn(taskRepository, "delete").mockResolvedValueOnce(true);

    const completeRes = await completeTask(
      new Request(`http://localhost/api/tasks/${TASK_ID}/complete`, { method: "POST" }),
      { params: Promise.resolve({ taskId: TASK_ID }) },
    );
    expect(completeRes.status).toBe(200);
    expect(((await completeRes.json()) as TaskDTO).completed).toBe(true);

    const deleteRes = await deleteTask(
      new Request(`http://localhost/api/tasks/${TASK_ID}`, { method: "DELETE" }),
      { params: Promise.resolve({ taskId: TASK_ID }) },
    );
    expect(deleteRes.status).toBe(204);
  });
});
