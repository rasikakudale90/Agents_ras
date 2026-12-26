export type PendingActionType = "DELETE_TASK" | "UPDATE_TASK" | "COMPLETE_TASK";

export type PendingActionStatus =
  | "REQUESTED"
  | "AWAITING_CONFIRMATION"
  | "CONFIRMED"
  | "EXECUTED"
  | "CANCELLED"
  | "EXPIRED"
  | "FAILED";

export interface FieldDiffItem {
  field: "title" | "description" | "dueDate" | "priority" | "completed";
  label: string;
  before: string | null;
  after: string | null;
}

export interface PendingActionDTO {
  id: string;
  actionType: string;
  resourceId: string;
  payload?: Record<string, unknown> | null;
  status: PendingActionStatus;
  expiresAt: string;
  consumedAt: string | null;
  createdAt: string;
}

export type AtomicConfirmOutcome =
  | { outcome: "EXECUTED"; action: PendingActionDTO }
  | { outcome: "NOT_FOUND" }
  | { outcome: "TASK_NOT_FOUND" }
  | { outcome: "EXPIRED" }
  | { outcome: "ALREADY_CONSUMED" };

export type CancelOutcome =
  | { outcome: "CANCELLED"; action: PendingActionDTO }
  | { outcome: "NOT_FOUND" }
  | { outcome: "ALREADY_CONSUMED" };
