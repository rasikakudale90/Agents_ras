"use client";

import * as React from "react";
import { formatFriendlyApiError } from "@/features/shared/api-client";
import type { TaskDTO } from "@/features/tasks/types";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { InlineError } from "@/components/ui/inline-error";

interface DeleteTaskDialogProps {
  task: TaskDTO | null;
  onClose: () => void;
  onConfirmDelete: (taskId: string) => Promise<void>;
}

export function DeleteTaskDialog({
  task,
  onClose,
  onConfirmDelete,
}: DeleteTaskDialogProps) {
  const [deleting, setDeleting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (task) setError(null);
  }, [task]);

  const handleConfirm = async () => {
    if (!task) return;
    setDeleting(true);
    setError(null);
    try {
      await onConfirmDelete(task.id);
      onClose();
    } catch (err) {
      setError(formatFriendlyApiError(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog
      open={Boolean(task)}
      onOpenChange={(open) => {
        if (!open && !deleting) onClose();
      }}
      title="Delete task"
      description="This permanently removes the task from your workspace."
    >
      <div className="space-y-4">
        {error ? <InlineError message={error} /> : null}
        <p className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-3.5 py-3 text-[14px] text-[var(--color-ink)]">
          Are you sure you want to delete{" "}
          <span className="font-semibold">&ldquo;{task?.title}&rdquo;</span>?
        </p>
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleConfirm} disabled={deleting}>
            {deleting ? "Deleting..." : "Delete task"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
