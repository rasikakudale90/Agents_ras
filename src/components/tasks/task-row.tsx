"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Calendar,
  Check,
  Flag,
  Pencil,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDueDate, isTaskOverdue } from "@/features/tasks/date-format";
import type { TaskDTO, TaskPriority } from "@/features/tasks/types";
import { SpeakerButton } from "@/components/ui/speaker-button";

interface TaskRowProps {
  task: TaskDTO;
  timeZone: string;
  busy?: boolean;
  onToggleComplete: (task: TaskDTO) => void;
  onEdit: (task: TaskDTO) => void;
  onRequestDelete: (task: TaskDTO) => void;
}

const PRIORITY_META: Record<
  TaskPriority,
  { label: string; badgeClass: string }
> = {
  HIGH: {
    label: "High",
    badgeClass:
      "border-[rgba(181,71,71,0.28)] bg-[rgba(181,71,71,0.08)] text-[var(--color-danger)]",
  },
  MEDIUM: {
    label: "Medium",
    badgeClass:
      "border-[rgba(58,100,140,0.24)] bg-[rgba(168,209,229,0.22)] text-[var(--color-primary)]",
  },
  LOW: {
    label: "Low",
    badgeClass:
      "border-[var(--color-border)] bg-[var(--color-surface-soft)] text-[var(--color-text-secondary)]",
  },
};

export function TaskRow({
  task,
  timeZone,
  busy = false,
  onToggleComplete,
  onEdit,
  onRequestDelete,
}: TaskRowProps) {
  const formattedDue = formatDueDate(task.dueDate, timeZone);
  const overdue = isTaskOverdue(task.dueDate, task.completed);
  const priority = PRIORITY_META[task.priority];

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
      className={cn(
        "group flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-4 py-3.5 shadow-[var(--shadow-tile)] transition-colors duration-150 sm:flex-row sm:items-start sm:justify-between",
        task.completed && "bg-[rgba(255,255,255,0.68)]",
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3.5">
        <button
          type="button"
          role="checkbox"
          aria-checked={task.completed}
          aria-label={task.completed ? `Mark "${task.title}" as pending` : `Complete "${task.title}"`}
          disabled={busy}
          onClick={() => onToggleComplete(task)}
          className={cn(
            "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border transition-colors cursor-pointer disabled:opacity-50",
            task.completed
              ? "border-[var(--color-navy)] bg-[var(--color-navy)] text-white"
              : "border-[var(--color-border-strong)] bg-white text-transparent hover:border-[var(--color-primary)]",
          )}
        >
          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "text-[15px] font-medium leading-[1.45] text-[var(--color-ink)] break-words",
                task.completed && "line-through text-[var(--color-text-muted)]",
              )}
            >
              {task.title}
            </span>
            {task.completed ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(40,122,89,0.25)] bg-[rgba(40,122,89,0.08)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-success)]">
                Done
              </span>
            ) : null}
          </div>

          {task.description ? (
            <p
              className={cn(
                "mt-1 text-[13px] leading-[1.5] text-[var(--color-text-secondary)] break-words",
                task.completed && "text-[var(--color-text-muted)]",
              )}
            >
              {task.description}
            </p>
          ) : null}

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                priority.badgeClass,
              )}
            >
              <Flag className="h-3 w-3" aria-hidden="true" />
              <span>{priority.label}</span>
            </span>

            {formattedDue ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                  overdue
                    ? "border-[rgba(181,71,71,0.3)] bg-[rgba(181,71,71,0.08)] text-[var(--color-danger)]"
                    : "border-[var(--color-border)] bg-[var(--color-surface-soft)] text-[var(--color-text-secondary)]",
                )}
              >
                {overdue ? (
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                )}
                <span>
                  {overdue ? `Overdue · ${formattedDue}` : `Due ${formattedDue}`}
                </span>
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-1 sm:pt-0.5">
        <SpeakerButton
          text={`${task.title}${task.description ? `. ${task.description}` : ""}`}
          label={`Read "${task.title}" aloud`}
        />
        <button
          type="button"
          onClick={() => onEdit(task)}
          disabled={busy}
          aria-label={`Edit "${task.title}"`}
          className="flex h-10 w-10 items-center justify-center rounded-[10px] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)] cursor-pointer disabled:opacity-50"
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onRequestDelete(task)}
          disabled={busy}
          aria-label={`Delete "${task.title}"`}
          className="flex h-10 w-10 items-center justify-center rounded-[10px] text-[var(--color-text-secondary)] transition-colors hover:bg-[rgba(181,71,71,0.09)] hover:text-[var(--color-danger)] cursor-pointer disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </motion.li>
  );
}
