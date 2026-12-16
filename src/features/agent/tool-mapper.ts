export const APPROVED_TOOL_NAMES = [
  "createTask",
  "getAllTasks",
  "getTaskById",
  "updateTask",
  "deleteTask",
  "completeTask",
  "getPendingTasks",
] as const;

export type ApprovedToolName = (typeof APPROVED_TOOL_NAMES)[number];

export type ToolActivityStatus =
  | "pending"
  | "running"
  | "succeeded"
  | "failed"
  | "awaiting_confirmation";

export interface PendingConfirmationData {
  confirmationId: string;
  taskId: string;
  taskTitle: string;
  status: "AWAITING_CONFIRMATION";
  expiresAt?: string;
  message: string;
}

export interface ToolActivityItem {
  toolCallId: string;
  toolName: string;
  status: ToolActivityStatus;
  input?: unknown;
  output?: unknown;
  errorText?: string;
  confirmation?: PendingConfirmationData;
}

const ACTIVE_LABELS: Record<string, string> = {
  createTask: "Creating task",
  getAllTasks: "Searching tasks",
  getTaskById: "Checking task details",
  updateTask: "Updating task",
  deleteTask: "Preparing delete confirmation",
  completeTask: "Completing task",
  getPendingTasks: "Checking pending tasks",
};

const DONE_LABELS: Record<string, string> = {
  createTask: "Created task",
  getAllTasks: "Loaded tasks",
  getTaskById: "Loaded task details",
  updateTask: "Updated task",
  deleteTask: "Waiting for confirmation",
  completeTask: "Completed task",
  getPendingTasks: "Checked pending tasks",
};

export function getToolActiveLabel(toolName: string): string {
  return ACTIVE_LABELS[toolName] ?? "Working on task";
}

export function getToolDoneLabel(toolName: string, status: ToolActivityStatus): string {
  if (status === "failed") return `${ACTIVE_LABELS[toolName] ?? "Tool"} failed`;
  if (status === "awaiting_confirmation") return "Waiting for confirmation";
  return DONE_LABELS[toolName] ?? "Completed action";
}

export function isMutatingTool(toolName: string): boolean {
  return toolName === "createTask" || toolName === "updateTask" || toolName === "completeTask";
}

export function extractPendingConfirmation(output: unknown): PendingConfirmationData | undefined {
  if (!output || typeof output !== "object") return undefined;
  const envelope = output as { ok?: unknown; data?: unknown };
  const payload = envelope.ok === true && envelope.data && typeof envelope.data === "object"
    ? (envelope.data as Record<string, unknown>)
    : (output as Record<string, unknown>);

  if (
    payload.status === "AWAITING_CONFIRMATION" &&
    typeof payload.confirmationId === "string" &&
    typeof payload.taskId === "string" &&
    typeof payload.taskTitle === "string"
  ) {
    return {
      confirmationId: payload.confirmationId,
      taskId: payload.taskId,
      taskTitle: payload.taskTitle,
      status: "AWAITING_CONFIRMATION",
      expiresAt: typeof payload.expiresAt === "string" ? payload.expiresAt : undefined,
      message:
        typeof payload.message === "string"
          ? payload.message
          : "Explicit confirmation is required before deleting this task.",
    };
  }
  return undefined;
}

export function extractToolOutputError(output: unknown): string | undefined {
  if (!output || typeof output !== "object") return undefined;
  const record = output as { ok?: unknown; error?: { message?: unknown } };
  if (record.ok === false && record.error && typeof record.error.message === "string") {
    return record.error.message;
  }
  return undefined;
}

export function summarizeToolOutput(toolName: string, output: unknown): string {
  const err = extractToolOutputError(output);
  if (err) return err;

  const confirmation = extractPendingConfirmation(output);
  if (confirmation) {
    return `Confirmation needed to delete "${confirmation.taskTitle}".`;
  }

  if (!output || typeof output !== "object") {
    return "Done.";
  }

  const envelope = output as { ok?: unknown; data?: unknown };
  const data = envelope.ok === true ? envelope.data : output;

  if (data && typeof data === "object") {
    const rec = data as Record<string, unknown>;
    if (Array.isArray(rec.items)) {
      const count = rec.items.length;
      return count === 1 ? "Found 1 matching task." : `Found ${count} matching tasks.`;
    }
    if (typeof rec.title === "string") {
      if (toolName === "createTask") return `Added "${rec.title}".`;
      if (toolName === "completeTask") return `Marked "${rec.title}" as completed.`;
      if (toolName === "updateTask") return `Updated "${rec.title}".`;
      return `Loaded "${rec.title}".`;
    }
  }

  return "Completed.";
}
