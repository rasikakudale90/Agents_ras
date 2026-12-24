"use client";

import * as React from "react";
import { ApiClientError, formatFriendlyApiError } from "@/features/shared/api-client";
import {
  isoToLocalDateTimeInput,
  localDateTimeInputToIso,
} from "@/features/tasks/date-format";
import type { TaskDTO, TaskPriority } from "@/features/tasks/types";
import { validateTaskForm } from "@/features/tasks/validation";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { InlineError } from "@/components/ui/inline-error";
import { MicButton } from "@/components/ui/mic-button";

interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingTask: TaskDTO | null;
  initialDraft?: {
    title?: string;
    priority?: TaskPriority;
  } | null;
  timeZone: string;
  onSubmitTask: (payload: {
    title: string;
    description: string | null;
    dueDate: string | null;
    priority: TaskPriority;
  }) => Promise<void>;
}

export function TaskFormDialog({
  open,
  onOpenChange,
  editingTask,
  initialDraft,
  timeZone,
  onSubmitTask,
}: TaskFormDialogProps) {
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [dueDateInput, setDueDateInput] = React.useState("");
  const [priority, setPriority] = React.useState<TaskPriority>("MEDIUM");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const titleId = React.useId();
  const descId = React.useId();
  const dueId = React.useId();
  const priorityId = React.useId();

  React.useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    setSubmitError(null);
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description ?? "");
      setDueDateInput(isoToLocalDateTimeInput(editingTask.dueDate, timeZone));
      setPriority(editingTask.priority);
    } else {
      setTitle(initialDraft?.title ?? "");
      setDescription("");
      setDueDateInput("");
      setPriority(initialDraft?.priority ?? "MEDIUM");
    }
  }, [open, editingTask, initialDraft, timeZone]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const validated = validateTaskForm({
      title,
      description,
      dueDateInput,
      priority,
    });

    if (!validated.ok) {
      setFieldErrors(validated.fieldErrors);
      return;
    }

    const dueIso = localDateTimeInputToIso(dueDateInput);
    if (dueDateInput.trim().length > 0 && !dueIso) {
      setFieldErrors({ dueDate: "Please enter a valid date and time." });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await onSubmitTask({
        title: validated.data.title,
        description: validated.data.description ? validated.data.description : null,
        dueDate: dueIso,
        priority: validated.data.priority,
      });
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiClientError && error.details) {
        const mapped: Record<string, string> = {};
        for (const [key, messages] of Object.entries(error.details)) {
          if (messages && messages[0]) mapped[key] = messages[0];
        }
        setFieldErrors(mapped);
      }
      setSubmitError(formatFriendlyApiError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={editingTask ? "Edit task" : "Add task"}
      description={
        editingTask
          ? "Update the task details below."
          : "Create a new task in your workspace."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {submitError ? <InlineError message={submitError} /> : null}

        <div>
          <label
            htmlFor={titleId}
            className="block text-[13px] font-medium text-[var(--color-ink)]"
          >
            Title <span className="text-[var(--color-danger)]">*</span>
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            <input
              id={titleId}
              name="title"
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Review weekly project notes"
              className="h-10 min-w-0 flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3 text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:outline-none"
            />
            <MicButton
              label="Dictate task title"
              className="h-10 w-10 shrink-0"
              onTranscript={(text) => setTitle(text.slice(0, 200))}
              onError={setSubmitError}
            />
          </div>
          {fieldErrors.title ? (
            <p className="mt-1 text-[12px] text-[var(--color-danger)]">{fieldErrors.title}</p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={descId}
            className="block text-[13px] font-medium text-[var(--color-ink)]"
          >
            Description
          </label>
          <textarea
            id={descId}
            name="description"
            rows={3}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional notes or details"
            className="mt-1.5 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3 py-2 text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:outline-none"
          />
          {fieldErrors.description ? (
            <p className="mt-1 text-[12px] text-[var(--color-danger)]">
              {fieldErrors.description}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor={priorityId}
              className="block text-[13px] font-medium text-[var(--color-ink)]"
            >
              Priority
            </label>
            <select
              id={priorityId}
              name="priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="mt-1.5 h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3 text-[14px] text-[var(--color-ink)] focus:border-[var(--color-border-focus)] focus:outline-none"
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </select>
          </div>

          <div>
            <label
              htmlFor={dueId}
              className="block text-[13px] font-medium text-[var(--color-ink)]"
            >
              Due date &amp; time
            </label>
            <input
              id={dueId}
              name="dueDate"
              type="datetime-local"
              value={dueDateInput}
              onChange={(e) => setDueDateInput(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3 text-[14px] text-[var(--color-ink)] focus:border-[var(--color-border-focus)] focus:outline-none"
            />
            {fieldErrors.dueDate ? (
              <p className="mt-1 text-[12px] text-[var(--color-danger)]">
                {fieldErrors.dueDate}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button variant="navy" type="submit" disabled={submitting}>
            {submitting
              ? editingTask
                ? "Saving..."
                : "Adding..."
              : editingTask
                ? "Save changes"
                : "Add task"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
