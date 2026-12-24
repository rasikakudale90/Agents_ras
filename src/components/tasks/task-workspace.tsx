"use client";

import * as React from "react";
import { AnimatePresence } from "framer-motion";
import { CheckCircle2, Plus } from "lucide-react";
import { formatFriendlyApiError } from "@/features/shared/api-client";
import type { TaskDTO, TaskPriority, TaskQueryFilters } from "@/features/tasks/types";
import {
  completeTaskRequest,
  createTaskRequest,
  deleteTaskRequest,
  updateTaskRequest,
  useTasks,
} from "@/features/tasks/use-tasks";
import { parseClassicVoiceCommand } from "@/lib/speech";
import { useWorkspace } from "@/components/layout/workspace-context";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/inline-error";
import { MicButton } from "@/components/ui/mic-button";
import { DeleteTaskDialog } from "./delete-task-dialog";
import { TaskFormDialog } from "./task-form-dialog";
import { TaskRow } from "./task-row";
import { TaskToolbar } from "./task-toolbar";

const DEFAULT_FILTERS: TaskQueryFilters = {
  status: "all",
  sortBy: "createdAt",
  sortOrder: "desc",
  limit: 50,
  offset: 0,
};

export function TaskWorkspace() {
  const { appTimezone, t } = useWorkspace();
  const [filters, setFilters] = React.useState<TaskQueryFilters>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = React.useState("");
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<TaskDTO | null>(null);
  const [voiceDraft, setVoiceDraft] = React.useState<{
    title?: string;
    priority?: TaskPriority;
  } | null>(null);
  const [voiceNotice, setVoiceNotice] = React.useState<string | null>(null);
  const [deletingTask, setDeletingTask] = React.useState<TaskDTO | null>(null);
  const [busyTaskId, setBusyTaskId] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setFilters((prev) => ({
        ...prev,
        q: searchInput.trim() || undefined,
        offset: 0,
      }));
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data, error, isLoading, mutate } = useTasks(filters);
  const tasks = data?.items ?? [];
  const total = data?.total ?? 0;

  const handleFiltersChange = (next: Partial<TaskQueryFilters>) => {
    setFilters((prev) => ({ ...prev, ...next }));
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setFilters(DEFAULT_FILTERS);
    setVoiceNotice(null);
  };

  const handleClassicVoiceTranscript = (transcript: string, isFinal: boolean) => {
    setActionError(null);
    if (!isFinal) {
      setVoiceNotice(`Listening: "${transcript}"`);
      return;
    }

    const command = parseClassicVoiceCommand(transcript);
    if (command.type === "filter") {
      setFilters((prev) => ({ ...prev, status: command.status, offset: 0 }));
      setVoiceNotice(`Voice command: showing ${command.status} tasks`);
      return;
    }
    if (command.type === "search") {
      setSearchInput(command.query);
      setVoiceNotice(`Voice search: "${command.query}"`);
      return;
    }

    setEditingTask(null);
    setVoiceDraft({ title: command.title, priority: command.priority });
    setVoiceNotice(`Voice draft: "${command.title}"`);
    setFormOpen(true);
  };

  const handleToggleComplete = async (task: TaskDTO) => {
    setActionError(null);
    setBusyTaskId(task.id);
    try {
      if (task.completed) {
        await updateTaskRequest(task.id, { completed: false });
      } else {
        await completeTaskRequest(task.id);
      }
    } catch (err) {
      setActionError(formatFriendlyApiError(err));
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleSubmitForm = async (payload: {
    title: string;
    description: string | null;
    dueDate: string | null;
    priority: TaskPriority;
  }) => {
    if (editingTask) {
      await updateTaskRequest(editingTask.id, payload);
    } else {
      await createTaskRequest(payload);
    }
  };

  const handleConfirmDelete = async (taskId: string) => {
    await deleteTaskRequest(taskId);
  };

  const hasActiveFilter =
    filters.status !== "all" || Boolean(filters.priority) || Boolean(filters.q);

  return (
    <section
      aria-label="Classic task workspace"
      className="mx-auto flex w-full max-w-[920px] flex-col px-4 py-6 sm:px-8 sm:py-8"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-[var(--color-ink)]">
            {t.classicHeading}
          </h1>
          <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
            {isLoading
              ? "Loading your tasks..."
              : total === 1
                ? "1 task in this view"
                : `${total} tasks in this view`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <MicButton
            label="Voice"
            showLabel
            onTranscript={handleClassicVoiceTranscript}
            onError={setActionError}
          />
          <Button
            variant="navy"
            size="md"
            onClick={() => {
              setEditingTask(null);
              setVoiceDraft(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>{t.addTask}</span>
          </Button>
        </div>
      </div>

      {voiceNotice ? (
        <p className="mt-3 text-[12.5px] text-[var(--color-text-secondary)]" role="status">
          {voiceNotice}
        </p>
      ) : null}

      {/* Search & Filters */}
      <div className="mt-6">
        <TaskToolbar
          filters={filters}
          searchInput={searchInput}
          onSearchChange={setSearchInput}
          onFiltersChange={handleFiltersChange}
          onResetFilters={handleResetFilters}
        />
      </div>

      {/* Errors */}
      {actionError ? (
        <InlineError message={actionError} className="mt-4" />
      ) : null}

      {error ? (
        <InlineError
          message={formatFriendlyApiError(error)}
          onRetry={() => void mutate()}
          className="mt-4"
        />
      ) : null}

      {/* Task List / Skeleton / Empty State */}
      <div className="mt-6 flex-1">
        {isLoading && tasks.length === 0 ? (
          <ul className="space-y-3" aria-label="Loading tasks">
            {[0, 1, 2].map((idx) => (
              <li
                key={idx}
                className="h-[84px] animate-pulse rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-solid)]/80"
              />
            ))}
          </ul>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface-solid)]/85 px-6 py-14 text-center shadow-[var(--shadow-tile)]">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-surface-soft)] text-[var(--color-primary)]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-[16px] font-semibold text-[var(--color-ink)]">
              {hasActiveFilter ? "No matching tasks" : t.noTasksTitle}
            </h2>
            <p className="mt-1.5 max-w-sm text-[13px] text-[var(--color-text-secondary)]">
              {hasActiveFilter
                ? "Try adjusting your search or filter settings to see more tasks."
                : t.noTasksBody}
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              {hasActiveFilter ? (
                <Button variant="secondary" onClick={handleResetFilters}>
                  Reset filters
                </Button>
              ) : null}
              <Button
                variant="navy"
                onClick={() => {
                  setEditingTask(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add Task
              </Button>
            </div>
          </div>
        ) : (
          <ul className="space-y-2.5" aria-label="Task list">
            <AnimatePresence initial={false}>
              {tasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  timeZone={appTimezone}
                  busy={busyTaskId === task.id}
                  onToggleComplete={handleToggleComplete}
                  onEdit={(item) => {
                    setEditingTask(item);
                    setFormOpen(true);
                  }}
                  onRequestDelete={(item) => setDeletingTask(item)}
                />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>

      {/* Create / Edit Dialog */}
      <TaskFormDialog
        open={formOpen}
        onOpenChange={(nextOpen) => {
          setFormOpen(nextOpen);
          if (!nextOpen) setVoiceDraft(null);
        }}
        editingTask={editingTask}
        initialDraft={voiceDraft}
        timeZone={appTimezone}
        onSubmitTask={handleSubmitForm}
      />

      {/* Classic Delete Confirmation Dialog */}
      <DeleteTaskDialog
        task={deletingTask}
        onClose={() => setDeletingTask(null)}
        onConfirmDelete={handleConfirmDelete}
      />
    </section>
  );
}
