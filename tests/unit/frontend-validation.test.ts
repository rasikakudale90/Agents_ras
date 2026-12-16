import { describe, expect, it } from "vitest";
import { buildTasksQueryString } from "@/features/tasks/use-tasks";
import { validateTaskForm } from "@/features/tasks/validation";

describe("Frontend task validation & query serialization", () => {
  it("rejects empty title", () => {
    const res = validateTaskForm({
      title: "   ",
      description: "",
      dueDateInput: "",
      priority: "MEDIUM",
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.fieldErrors.title).toContain("Title is required");
    }
  });

  it("accepts valid task form values", () => {
    const res = validateTaskForm({
      title: "Buy groceries",
      description: "Milk and bread",
      dueDateInput: "2026-12-20T18:00",
      priority: "HIGH",
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.title).toBe("Buy groceries");
      expect(res.data.priority).toBe("HIGH");
    }
  });

  it("serializes task filter query parameters cleanly", () => {
    const qs = buildTasksQueryString({
      status: "pending",
      priority: "HIGH",
      q: "report",
      sortBy: "dueDate",
      sortOrder: "asc",
      limit: 50,
      offset: 0,
    });
    expect(qs).toBe(
      "status=pending&priority=HIGH&q=report&sortBy=dueDate&sortOrder=asc&limit=50&offset=0",
    );
  });
});
