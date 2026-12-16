export type PendingActionStatus =
  | "REQUESTED"
  | "AWAITING_CONFIRMATION"
  | "CONFIRMED"
  | "EXECUTED"
  | "CANCELLED"
  | "EXPIRED"
  | "FAILED";

export interface PendingActionDTO {
  id: string;
  actionType: string;
  resourceId: string;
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
