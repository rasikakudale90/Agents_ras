import { describe, expect, it } from "vitest";
import {
  createTaskSchema,
  listTasksQuerySchema,
  pendingTasksQuerySchema,
  updateTaskSchema,
} from "@/server/validation/task.schemas";

describe("task Zod schemas", () => {
  it("validates and defaults createTaskSchema", () => {
    const parsed = createTaskSchema.parse({
      title: "  Submit assignment  ",
      dueDate: "2026-12-20T18:30:00.000Z",
    });

    expect(parsed.title).toBe("Submit assignment");
    expect(parsed.description).toBeNull();
    expect(parsed.priority).toBe("MEDIUM");
    expect(parsed.dueDate).toBeInstanceOf(Date);
    expect(parsed.dueDate?.toISOString()).toBe("2026-12-20T18:30:00.000Z");
  });

  it("rejects empty title, oversized title/description, and unknown fields", () => {
    expect(createTaskSchema.safeParse({ title: "   " }).success).toBe(false);
    expect(createTaskSchema.safeParse({ title: "a".repeat(201) }).success).toBe(false);
    expect(
      createTaskSchema.safeParse({ title: "Valid", description: "a".repeat(2001) }).success,
    ).toBe(false);
    expect(createTaskSchema.safeParse({ title: "Valid", userId: "spoofed" }).success).toBe(false);
  });

  it("rejects empty updateTaskSchema patch and invalid dueDate", () => {
    expect(updateTaskSchema.safeParse({}).success).toBe(false);
    expect(updateTaskSchema.safeParse({ dueDate: "not-a-date" }).success).toBe(false);

    const validPatch = updateTaskSchema.safeParse({ priority: "HIGH", completed: true });
    expect(validPatch.success).toBe(true);
  });

  it("bounds listTasksQuerySchema and pendingTasksQuerySchema", () => {
    const defaults = listTasksQuerySchema.parse({});
    expect(defaults.status).toBe("all");
    expect(defaults.sortBy).toBe("createdAt");
    expect(defaults.sortOrder).toBe("desc");
    expect(defaults.limit).toBe(20);
    expect(defaults.offset).toBe(0);

    expect(listTasksQuerySchema.safeParse({ limit: 101 }).success).toBe(false);
    expect(listTasksQuerySchema.safeParse({ offset: -1 }).success).toBe(false);
    expect(pendingTasksQuerySchema.safeParse({ limit: 0 }).success).toBe(false);
  });
});
