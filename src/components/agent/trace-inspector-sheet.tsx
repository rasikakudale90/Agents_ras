"use client";

import { useConversationTraces } from "@/features/conversations/use-conversations";
import { Sheet } from "@/components/ui/sheet";
import { InlineError } from "@/components/ui/inline-error";
import { formatFriendlyApiError } from "@/features/shared/api-client";

interface TraceInspectorSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversationId: string | null;
}

export function TraceInspectorSheet({
  open,
  onOpenChange,
  conversationId,
}: TraceInspectorSheetProps) {
  const { data, error, isLoading } = useConversationTraces(conversationId, open);
  const traces = data?.items ?? [];

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      side="right"
      title="Tool Execution Traces"
    >
      {isLoading ? (
        <p className="py-4 text-[13px] text-[var(--color-text-secondary)]">
          Loading tool traces...
        </p>
      ) : error ? (
        <InlineError message={formatFriendlyApiError(error)} />
      ) : traces.length === 0 ? (
        <p className="py-4 text-[13px] text-[var(--color-text-secondary)]">
          No tool calls recorded for this conversation yet.
        </p>
      ) : (
        <ul className="space-y-2.5 pb-4">
          {traces.map((trace) => (
            <li
              key={trace.id}
              className="rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface-soft)] p-3 text-[12px]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-semibold text-[var(--color-ink)]">
                  {trace.toolName}
                </span>
                <span className="font-mono text-[11px] text-[var(--color-text-secondary)]">
                  {trace.durationMs}ms
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-[var(--color-text-muted)]">
                {new Date(trace.createdAt).toLocaleString()}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
