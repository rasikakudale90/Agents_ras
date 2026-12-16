"use client";

import { Flag, ListTodo, Plus, PlusCircle, Search } from "lucide-react";
import { useWorkspace } from "@/components/layout/workspace-context";

export interface QuickPromptOption {
  id: string;
  label: string;
  prompt: string;
  icon: "add" | "pending" | "search" | "priority";
  autoSend: boolean;
}

function TileIcon({ kind }: { kind: QuickPromptOption["icon"] }) {
  switch (kind) {
    case "add":
      return <PlusCircle className="h-4 w-4" />;
    case "pending":
      return <ListTodo className="h-4 w-4" />;
    case "search":
      return <Search className="h-4 w-4" />;
    case "priority":
      return <Flag className="h-4 w-4" />;
  }
}

export function QuickPromptTiles({
  onSelectPrompt,
}: {
  onSelectPrompt: (prompt: string, autoSend: boolean) => void;
}) {
  const { t } = useWorkspace();

  const items: QuickPromptOption[] = [
    {
      id: "add-task",
      label: t.quickTiles.addLabel,
      prompt: t.quickTiles.addPrompt,
      icon: "add",
      autoSend: false,
    },
    {
      id: "pending-tasks",
      label: t.quickTiles.pendingLabel,
      prompt: t.quickTiles.pendingPrompt,
      icon: "pending",
      autoSend: true,
    },
    {
      id: "find-task",
      label: t.quickTiles.findLabel,
      prompt: t.quickTiles.findPrompt,
      icon: "search",
      autoSend: false,
    },
    {
      id: "high-priority",
      label: t.quickTiles.priorityLabel,
      prompt: t.quickTiles.priorityPrompt,
      icon: "priority",
      autoSend: true,
    },
  ];

  return (
    <div className="grid w-full max-w-[620px] grid-cols-1 gap-3 sm:grid-cols-2">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onSelectPrompt(item.prompt, item.autoSend)}
          className="group flex min-h-[48px] sm:min-h-[56px] items-center justify-between gap-3 rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface-solid)]/92 px-3.5 py-2 text-left shadow-[var(--shadow-tile)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--color-border-strong)] hover:bg-white cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-navy)] text-white">
              <TileIcon kind={item.icon} />
            </span>
            <span className="text-[13.5px] font-medium text-[var(--color-ink)]">
              {item.label}
            </span>
          </div>
          <Plus
            className="h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-colors group-hover:text-[var(--color-ink)]"
            aria-hidden="true"
          />
        </button>
      ))}
    </div>
  );
}
