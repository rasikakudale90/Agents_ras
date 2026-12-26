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

export type ConfirmationActionType = "DELETE_TASK" | "UPDATE_TASK" | "COMPLETE_TASK";

export interface ConfirmationFieldDiff {
  field: string;
  label: string;
  before: string | null;
  after: string | null;
}

export interface PendingConfirmationData {
  confirmationId: string;
  actionType: ConfirmationActionType;
  taskId: string;
  taskTitle: string;
  changes?: ConfirmationFieldDiff[];
  status: "AWAITING_CONFIRMATION";
  expiresAt?: string;
  message: string;
}

export interface ClarificationCandidate {
  id: string;
  title: string;
  priority: string;
  dueDate: string | null;
  completed: boolean;
  description: string | null;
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
  updateTask: "Preparing update preview",
  deleteTask: "Preparing delete confirmation",
  completeTask: "Preparing completion preview",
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
    const rawActionType = payload.actionType;
    const actionType: ConfirmationActionType =
      rawActionType === "UPDATE_TASK" || rawActionType === "COMPLETE_TASK"
        ? rawActionType
        : "DELETE_TASK";

    const changes = Array.isArray(payload.changes)
      ? payload.changes.filter(
          (item): item is ConfirmationFieldDiff =>
            Boolean(
              item &&
                typeof item === "object" &&
                typeof (item as ConfirmationFieldDiff).field === "string" &&
                typeof (item as ConfirmationFieldDiff).label === "string",
            ),
        )
      : undefined;

    return {
      confirmationId: payload.confirmationId,
      actionType,
      taskId: payload.taskId,
      taskTitle: payload.taskTitle,
      changes,
      status: "AWAITING_CONFIRMATION",
      expiresAt: typeof payload.expiresAt === "string" ? payload.expiresAt : undefined,
      message:
        typeof payload.message === "string"
          ? payload.message
          : "Explicit confirmation is required before applying this action.",
    };
  }
  return undefined;
}

export function extractClarificationCandidates(
  tools: ToolActivityItem[],
): ClarificationCandidate[] {
  const hasMutationOrConfirmation = tools.some(
    (t) =>
      t.confirmation ||
      t.toolName === "createTask" ||
      t.toolName === "updateTask" ||
      t.toolName === "completeTask" ||
      t.toolName === "deleteTask",
  );
  if (hasMutationOrConfirmation) return [];

  for (let i = tools.length - 1; i >= 0; i -= 1) {
    const tool = tools[i];
    if (!tool || tool.status !== "succeeded") continue;
    if (tool.toolName !== "getAllTasks" && tool.toolName !== "getPendingTasks") continue;

    const envelope = tool.output as { ok?: unknown; data?: unknown } | undefined;
    const data = envelope?.ok === true ? envelope.data : tool.output;
    const rawItems = Array.isArray(data)
      ? data
      : data && typeof data === "object" && Array.isArray((data as { items?: unknown }).items)
        ? (data as { items: unknown[] }).items
        : [];

    if (rawItems.length >= 2 && rawItems.length <= 6) {
      return rawItems
        .filter(
          (item): item is Record<string, unknown> =>
            Boolean(
              item &&
                typeof item === "object" &&
                typeof (item as { id?: unknown }).id === "string" &&
                typeof (item as { title?: unknown }).title === "string",
            ),
        )
        .map((item) => ({
          id: item.id as string,
          title: item.title as string,
          priority: typeof item.priority === "string" ? item.priority : "MEDIUM",
          dueDate: typeof item.dueDate === "string" ? item.dueDate : null,
          completed: Boolean(item.completed),
          description: typeof item.description === "string" ? item.description : null,
        }));
    }
  }
  return [];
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
    if (confirmation.actionType === "UPDATE_TASK") {
      return `Preview ready to update "${confirmation.taskTitle}".`;
    }
    if (confirmation.actionType === "COMPLETE_TASK") {
      return `Preview ready to complete "${confirmation.taskTitle}".`;
    }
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
