"use client";

import * as React from "react";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { useWorkspace } from "@/components/layout/workspace-context";
import type {
  SortOrder,
  TaskPriority,
  TaskQueryFilters,
  TaskSortField,
  TaskStatusFilter,
} from "@/features/tasks/types";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";

interface TaskToolbarProps {
  filters: TaskQueryFilters;
  searchInput: string;
  onSearchChange: (value: string) => void;
  onFiltersChange: (next: Partial<TaskQueryFilters>) => void;
  onResetFilters: () => void;
}

export function TaskToolbar({
  filters,
  searchInput,
  onSearchChange,
  onFiltersChange,
  onResetFilters,
}: TaskToolbarProps) {
  const { t } = useWorkspace();
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false);

  const hasActiveFilters =
    filters.status !== "all" ||
    Boolean(filters.priority) ||
    Boolean(filters.q) ||
    filters.sortBy !== "createdAt" ||
    filters.sortOrder !== "desc";

  const filterControls = (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <label className="flex items-center gap-2 text-[13px] text-[var(--color-text-secondary)]">
        <span className="sr-only">Filter by status</span>
        <select
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => onFiltersChange({ status: e.target.value as TaskStatusFilter, offset: 0 })}
          className="h-10 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3 text-[13px] text-[var(--color-ink)] focus:border-[var(--color-border-focus)] focus:outline-none"
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
        </select>
      </label>

      <label className="flex items-center gap-2 text-[13px] text-[var(--color-text-secondary)]">
        <span className="sr-only">Filter by priority</span>
        <select
          aria-label="Filter by priority"
          value={filters.priority ?? ""}
          onChange={(e) =>
            onFiltersChange({
              priority: e.target.value ? (e.target.value as TaskPriority) : undefined,
              offset: 0,
            })
          }
          className="h-10 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3 text-[13px] text-[var(--color-ink)] focus:border-[var(--color-border-focus)] focus:outline-none"
        >
          <option value="">All priorities</option>
          <option value="HIGH">High priority</option>
          <option value="MEDIUM">Medium priority</option>
          <option value="LOW">Low priority</option>
        </select>
      </label>

      <label className="flex items-center gap-2 text-[13px] text-[var(--color-text-secondary)]">
        <span className="sr-only">Sort tasks by</span>
        <select
          aria-label="Sort tasks by"
          value={`${filters.sortBy}:${filters.sortOrder}`}
          onChange={(e) => {
            const [sortBy, sortOrder] = e.target.value.split(":") as [TaskSortField, SortOrder];
            onFiltersChange({ sortBy, sortOrder, offset: 0 });
          }}
          className="h-10 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3 text-[13px] text-[var(--color-ink)] focus:border-[var(--color-border-focus)] focus:outline-none"
        >
          <option value="createdAt:desc">Newest first</option>
          <option value="createdAt:asc">Oldest first</option>
          <option value="dueDate:asc">Due soonest</option>
          <option value="dueDate:desc">Due latest</option>
          <option value="priority:desc">Highest priority</option>
          <option value="priority:asc">Lowest priority</option>
        </select>
      </label>

      {hasActiveFilters ? (
        <Button variant="ghost" size="sm" onClick={onResetFilters} className="h-10">
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </Button>
      ) : null}
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search tasks"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.searchTasksPlaceholder}
            className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-solid)] pl-10 pr-3.5 text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-text-muted)] shadow-2xs focus:border-[var(--color-border-focus)] focus:outline-none"
          />
        </div>

        <Button
          variant="secondary"
          size="md"
          onClick={() => setMobileSheetOpen(true)}
          className="sm:hidden"
          aria-label="Open filters and sort"
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>Filters</span>
        </Button>
      </div>

      <div className="hidden sm:block">{filterControls}</div>

      <Sheet
        open={mobileSheetOpen}
        onOpenChange={setMobileSheetOpen}
        side="bottom"
        title="Filter & Sort Tasks"
      >
        <div className="space-y-4 pb-4">{filterControls}</div>
      </Sheet>
    </div>
  );
}
