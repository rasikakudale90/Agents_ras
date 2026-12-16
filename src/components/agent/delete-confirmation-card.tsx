"use client";

import * as React from "react";
import { AlertTriangle, Check, X } from "lucide-react";
import { formatFriendlyApiError } from "@/features/shared/api-client";
import {
  cancelDeletionRequest,
  confirmDeletionRequest,
} from "@/features/agent/stream-client";
import type { PendingConfirmationData } from "@/features/agent/tool-mapper";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/inline-error";

interface DeleteConfirmationCardProps {
  confirmation: PendingConfirmationData;
}

export function DeleteConfirmationCard({ confirmation }: DeleteConfirmationCardProps) {
  const [resolution, setResolution] = React.useState<"pending" | "confirmed" | "cancelled">("pending");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleConfirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await confirmDeletionRequest(confirmation.confirmationId);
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
      await cancelDeletionRequest(confirmation.confirmationId);
      setResolution("cancelled");
    } catch (err) {
      setError(formatFriendlyApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (resolution === "confirmed") {
    return (
      <div className="flex items-center gap-2.5 rounded-[14px] border border-[rgba(40,122,89,0.28)] bg-[rgba(40,122,89,0.08)] px-4 py-3 text-[13px] font-medium text-[var(--color-success)]">
        <Check className="h-4 w-4 shrink-0" />
        <span>Deleted &ldquo;{confirmation.taskTitle}&rdquo;.</span>
      </div>
    );
  }

  if (resolution === "cancelled") {
    return (
      <div className="flex items-center gap-2.5 rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-4 py-3 text-[13px] text-[var(--color-text-secondary)]">
        <X className="h-4 w-4 shrink-0" />
        <span>Deletion cancelled. &ldquo;{confirmation.taskTitle}&rdquo; was kept.</span>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label={`Confirm deletion of ${confirmation.taskTitle}`}
      className="rounded-[14px] border border-[rgba(181,71,71,0.32)] bg-white p-4 shadow-[var(--shadow-tile)]"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[rgba(181,71,71,0.1)] text-[var(--color-danger)]">
          <AlertTriangle className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-[var(--color-ink)]">
            Confirm task deletion
          </p>
          <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
            Permanently delete{" "}
            <span className="font-medium text-[var(--color-ink)]">
              &ldquo;{confirmation.taskTitle}&rdquo;
            </span>
            ? This action cannot be undone.
          </p>

          {error ? <InlineError message={error} className="mt-3" /> : null}

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <Button
              variant="danger"
              size="sm"
              onClick={handleConfirm}
              disabled={submitting}
            >
              {submitting ? "Deleting..." : "Confirm delete"}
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
