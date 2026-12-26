"use client";

import * as React from "react";
import { AlertTriangle, ArrowRight, Check, CheckCircle2, Pencil, X } from "lucide-react";
import { formatFriendlyApiError } from "@/features/shared/api-client";
import {
  cancelActionRequest,
  confirmActionRequest,
} from "@/features/agent/stream-client";
import type {
  ConfirmationFieldDiff,
  PendingConfirmationData,
} from "@/features/agent/tool-mapper";
import { formatDueDate } from "@/features/tasks/date-format";
import { useWorkspace } from "@/components/layout/workspace-context";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/inline-error";

interface ActionConfirmationCardProps {
  confirmation: PendingConfirmationData;
}

function formatDiffValue(
  diff: ConfirmationFieldDiff,
  value: string | null,
  timezone: string,
): string {
  if (value === null || value === "") return "None";
  if (diff.field === "dueDate") {
    return formatDueDate(value, timezone) ?? value;
  }
  return value;
}

export function ActionConfirmationCard({ confirmation }: ActionConfirmationCardProps) {
  const { appTimezone } = useWorkspace();
  const [resolution, setResolution] = React.useState<"pending" | "confirmed" | "cancelled">("pending");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const isDelete = confirmation.actionType === "DELETE_TASK";
  const isComplete = confirmation.actionType === "COMPLETE_TASK";
  const isUpdate = confirmation.actionType === "UPDATE_TASK";

  const handleConfirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await confirmActionRequest(confirmation.confirmationId);
      setResolution("confirmed");
    } catch (err) {
      setError(formatFriendlyApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await cancelActionRequest(confirmation.confirmationId);
      setResolution("cancelled");
    } catch (err) {
      setError(formatFriendlyApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (resolution === "confirmed") {
    const confirmedText = isDelete
      ? `Deleted “${confirmation.taskTitle}”.`
      : isComplete
        ? `Completed “${confirmation.taskTitle}”.`
        : `Updated “${confirmation.taskTitle}”.`;

    return (
      <div className="flex items-center gap-2.5 rounded-[14px] border border-[rgba(40,122,89,0.28)] bg-[rgba(40,122,89,0.08)] px-4 py-3 text-[13px] font-medium text-[var(--color-success)]">
        <Check className="h-4 w-4 shrink-0" />
        <span>{confirmedText}</span>
      </div>
    );
  }

  if (resolution === "cancelled") {
    const cancelledText = isDelete
      ? `Deletion cancelled. “${confirmation.taskTitle}” was kept.`
      : isComplete
        ? `Completion cancelled. “${confirmation.taskTitle}” remains pending.`
        : `Update cancelled. “${confirmation.taskTitle}” was not changed.`;

    return (
      <div className="flex items-center gap-2.5 rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-4 py-3 text-[13px] text-[var(--color-text-secondary)]">
        <X className="h-4 w-4 shrink-0" />
        <span>{cancelledText}</span>
      </div>
    );
  }

  const titleText = isDelete
    ? "Confirm task deletion"
    : isComplete
      ? "Preview task completion"
      : "Preview task update";

  const confirmLabel = isDelete
    ? submitting
      ? "Deleting..."
      : "Confirm delete"
    : isComplete
      ? submitting
        ? "Completing..."
        : "Confirm complete"
      : submitting
        ? "Updating..."
        : "Confirm update";

  const changes = confirmation.changes ?? [];

  return (
    <div
      role="region"
      aria-label={`${titleText} for ${confirmation.taskTitle}`}
      className={
        isDelete
          ? "rounded-[14px] border border-[rgba(181,71,71,0.32)] bg-white p-4 shadow-[var(--shadow-tile)]"
          : "rounded-[14px] border border-[rgba(55,95,255,0.24)] bg-white p-4 shadow-[var(--shadow-tile)]"
      }
    >
      <div className="flex items-start gap-3">
        <div
          className={
            isDelete
              ? "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[rgba(181,71,71,0.1)] text-[var(--color-danger)]"
              : isComplete
                ? "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[rgba(40,122,89,0.12)] text-[var(--color-success)]"
                : "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[rgba(55,95,255,0.1)] text-[var(--color-primary)]"
          }
        >
          {isDelete ? (
            <AlertTriangle className="h-4 w-4" />
          ) : isComplete ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <Pencil className="h-4 w-4" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-[var(--color-ink)]">{titleText}</p>

          {isDelete ? (
            <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
              Permanently delete{" "}
              <span className="font-medium text-[var(--color-ink)]">
                &ldquo;{confirmation.taskTitle}&rdquo;
              </span>
              ? This action cannot be undone.
            </p>
          ) : (
            <>
              <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
                {isUpdate ? "Review proposed changes for " : "Mark "}
                <span className="font-medium text-[var(--color-ink)]">
                  &ldquo;{confirmation.taskTitle}&rdquo;
                </span>
                {isUpdate ? " before saving:" : " as completed?"}
              </p>

              {changes.length > 0 ? (
                <div className="mt-2.5 flex flex-col gap-1.5 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-3 py-2 text-[12px]">
                  {changes.map((diff) => (
                    <div
                      key={diff.field}
                      className="flex flex-wrap items-center gap-1.5 text-[var(--color-ink)]"
                    >
                      <span className="font-medium text-[var(--color-text-secondary)]">
                        {diff.label}:
                      </span>
                      <span className="line-through opacity-65 break-all">
                        {formatDiffValue(diff, diff.before, appTimezone)}
                      </span>
                      <ArrowRight className="h-3 w-3 shrink-0 text-[var(--color-primary)]" />
                      <span className="font-medium text-[var(--color-ink)] break-all">
                        {formatDiffValue(diff, diff.after, appTimezone)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-[12px] text-[var(--color-text-secondary)]">
                  No field changes detected.
                </p>
              )}
            </>
          )}

          {error ? <InlineError message={error} className="mt-3" /> : null}

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <Button
              variant={isDelete ? "danger" : "primary"}
              size="sm"
              onClick={handleConfirm}
              disabled={submitting}
            >
              {confirmLabel}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCancel}
              disabled={submitting}
            >
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
