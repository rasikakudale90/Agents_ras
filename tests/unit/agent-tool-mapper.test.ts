import { describe, expect, it } from "vitest";
import {
  extractClarificationCandidates,
  extractPendingConfirmation,
  extractToolOutputError,
  getToolActiveLabel,
  getToolDoneLabel,
  summarizeToolOutput,
} from "@/features/agent/tool-mapper";

describe("Agent tool mapper", () => {
  it("maps active and done labels for approved tools", () => {
    expect(getToolActiveLabel("getPendingTasks")).toBe("Checking pending tasks");
    expect(getToolDoneLabel("createTask", "succeeded")).toBe("Created task");
    expect(getToolDoneLabel("deleteTask", "awaiting_confirmation")).toBe(
      "Waiting for confirmation",
    );
  });

  it("extracts AWAITING_CONFIRMATION payload from deleteTask output", () => {
    const confirmation = extractPendingConfirmation({
      ok: true,
      data: {
        confirmationId: "conf-123",
        taskId: "task-456",
        taskTitle: "Pay electricity bill",
        status: "AWAITING_CONFIRMATION",
        message: "Confirm deletion",
      },
    });
    expect(confirmation?.confirmationId).toBe("conf-123");
    expect(confirmation?.taskTitle).toBe("Pay electricity bill");
  });

  it("extracts error messages from failed tool envelopes", () => {
    const output = {
      ok: false,
      error: { code: "NOT_FOUND", message: "Task not found." },
    };
    expect(extractToolOutputError(output)).toBe("Task not found.");
    expect(summarizeToolOutput("getTaskById", output)).toBe("Task not found.");
  });

  it("summarizes task list counts cleanly", () => {
    expect(
      summarizeToolOutput("getAllTasks", {
        ok: true,
        data: { items: [{ id: "1" }, { id: "2" }] },
      }),
    ).toBe("Found 2 matching tasks.");
  });

  it("extracts UPDATE_TASK and COMPLETE_TASK preview diffs and clarification candidates", () => {
    const updateOutput = {
      ok: true,
      data: {
        confirmationId: "conf-upd",
        actionType: "UPDATE_TASK",
        taskId: "task-1",
        taskTitle: "Call client",
        changes: [
          { field: "priority", label: "Priority", before: "MEDIUM", after: "HIGH" },
        ],
        status: "AWAITING_CONFIRMATION",
        message: "Preview ready",
      },
    };
    const parsed = extractPendingConfirmation(updateOutput);
    expect(parsed?.actionType).toBe("UPDATE_TASK");
    expect(parsed?.changes).toHaveLength(1);
    expect(summarizeToolOutput("updateTask", updateOutput)).toBe(
      'Preview ready to update "Call client".',
    );

    const candidates = extractClarificationCandidates([
      {
        toolCallId: "tc-list",
        toolName: "getAllTasks",
        status: "succeeded",
        output: {
          ok: true,
          data: {
            items: [
              { id: "1", title: "Call client", priority: "HIGH", dueDate: null, completed: false },
              { id: "2", title: "Call client", priority: "LOW", dueDate: "2026-12-27T10:00:00.000Z", completed: false },
            ],
          },
        },
      },
    ]);
    expect(candidates).toHaveLength(2);
    expect(candidates[0]?.priority).toBe("HIGH");
  });
});
