"use client";

import * as React from "react";
import { Check, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/components/layout/workspace-context";
import type { ConversationSummaryDTO } from "@/features/conversations/types";

interface ConversationListProps {
  conversations: ConversationSummaryDTO[];
  activeId: string | null;
  loading?: boolean;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onRename: (id: string, title: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function ConversationList({
  conversations,
  activeId,
  loading = false,
  onSelect,
  onNewChat,
  onRename,
  onDelete,
}: ConversationListProps) {
  const { t } = useWorkspace();
  const [search, setSearch] = React.useState("");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editTitle, setEditTitle] = React.useState("");
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => c.title.toLowerCase().includes(q));
  }, [conversations, search]);

  const handleSaveRename = async (id: string) => {
    const trimmed = editTitle.trim();
    if (!trimmed) {
      setEditingId(null);
      return;
    }
    setBusyId(id);
    try {
      await onRename(id, trimmed);
      setEditingId(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await onDelete(id);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-[var(--color-ink)]">
          {t.chatHistory}
        </h2>
      </div>

      <div className="relative mt-3">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-text-muted)]"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Search conversations"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.searchChatsPlaceholder}
          className="h-9 w-full rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-solid)] pl-8 pr-3 text-[13px] text-[var(--color-ink)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-border-focus)] focus:outline-none"
        />
      </div>

      <button
        type="button"
        onClick={onNewChat}
        className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--color-navy)] px-3 text-[13px] font-medium text-white shadow-xs transition-colors hover:bg-[#232D49] cursor-pointer"
      >
        <Plus className="h-4 w-4" />
        <span>{t.newChat}</span>
      </button>

      <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-0.5">
        {loading && conversations.length === 0 ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-[12px] border border-[var(--color-border)] bg-white/70"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="px-2 py-4 text-center text-[12px] text-[var(--color-text-muted)]">
            {search.trim() ? "No matching chats" : "No conversations yet"}
          </p>
        ) : (
          filtered.map((conv) => {
            const isActive = conv.id === activeId;
            const isEditing = editingId === conv.id;

            return (
              <div
                key={conv.id}
                className={cn(
                  "group relative rounded-[12px] border px-3 py-2.5 transition-colors",
                  isActive
                    ? "border-[var(--color-primary)] bg-white shadow-[var(--shadow-tile)]"
                    : "border-[var(--color-border)] bg-white/75 hover:bg-white",
                )}
              >
                {isEditing ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      aria-label="Rename conversation"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void handleSaveRename(conv.id);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      autoFocus
                      maxLength={80}
                      className="h-7 min-w-0 flex-1 rounded-[6px] border border-[var(--color-border-focus)] bg-white px-2 text-[12px] text-[var(--color-ink)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSaveRename(conv.id)}
                      disabled={busyId === conv.id}
                      aria-label="Save conversation title"
                      className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--color-success)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel rename"
                      className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelect(conv.id)}
                      className="min-w-0 flex-1 text-left text-[13px] font-medium leading-[1.35] text-[var(--color-ink)] line-clamp-2 cursor-pointer"
                    >
                      {conv.title}
                    </button>
                    <div className="flex shrink-0 items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(conv.id);
                          setEditTitle(conv.title);
                        }}
                        disabled={busyId === conv.id}
                        aria-label={`Rename "${conv.title}"`}
                        className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)] cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(conv.id)}
                        disabled={busyId === conv.id}
                        aria-label={`Delete "${conv.title}"`}
                        className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--color-text-secondary)] hover:bg-[rgba(181,71,71,0.1)] hover:text-[var(--color-danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
