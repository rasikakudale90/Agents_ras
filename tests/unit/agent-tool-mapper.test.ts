import { describe, expect, it } from "vitest";
import {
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
});
