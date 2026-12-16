"use client";

import { AlertCircle, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getToolActiveLabel,
  getToolDoneLabel,
  summarizeToolOutput,
  type ToolActivityItem,
} from "@/features/agent/tool-mapper";

export function ToolActivityCard({ item }: { item: ToolActivityItem }) {
  const isRunning = item.status === "running" || item.status === "pending";
  const isFailed = item.status === "failed";
  const isAwaiting = item.status === "awaiting_confirmation";

  const title = isRunning
    ? getToolActiveLabel(item.toolName)
    : getToolDoneLabel(item.toolName, item.status);

  const summary = isRunning
    ? "Executing against your task workspace..."
    : isFailed
      ? item.errorText || "Action could not be completed."
      : summarizeToolOutput(item.toolName, item.output);

  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-[12px] border px-3.5 py-2.5 text-[13px]",
        isFailed
          ? "border-[rgba(181,71,71,0.28)] bg-[rgba(181,71,71,0.06)] text-[var(--color-danger)]"
          : isAwaiting
            ? "border-[rgba(169,107,33,0.3)] bg-[rgba(169,107,33,0.07)] text-[var(--color-warning)]"
            : "border-[var(--color-border)] bg-[var(--color-surface-solid)]/90 text-[var(--color-ink)]",
      )}
    >
      <span className="mt-0.5 shrink-0" aria-hidden="true">
        {isRunning ? (
          <Loader2 className="h-4 w-4 animate-spin text-[var(--color-primary)]" />
        ) : isFailed ? (
          <AlertCircle className="h-4 w-4 text-[var(--color-danger)]" />
        ) : isAwaiting ? (
          <Clock className="h-4 w-4 text-[var(--color-warning)]" />
        ) : (
          <CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" />
        )}
      </span>

      <div className="min-w-0 flex-1">
        <div className="font-medium leading-[1.35]">{title}</div>
        <div className="mt-0.5 text-[12px] text-[var(--color-text-secondary)] break-words">
          {summary}
        </div>
      </div>
    </div>
  );
}
