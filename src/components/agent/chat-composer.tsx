"use client";

import * as React from "react";
import { ArrowUp, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/components/layout/workspace-context";
import { MicButton } from "@/components/ui/mic-button";

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop?: () => void;
  streaming?: boolean;
  disabled?: boolean;
  placeholder?: string;
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
}

export function ChatComposer({
  value,
  onChange,
  onSend,
  onStop,
  streaming = false,
  disabled = false,
  placeholder,
  inputRef,
}: ChatComposerProps) {
  const { t, language } = useWorkspace();
  const [micListening, setMicListening] = React.useState(false);
  const [micError, setMicError] = React.useState<string | null>(null);
  const baseValueRef = React.useRef("");
  const canSend = value.trim().length > 0 && !disabled && !streaming;

  const handleListeningChange = (listening: boolean) => {
    setMicListening(listening);
    if (listening) {
      setMicError(null);
      baseValueRef.current = value.trim();
    } else {
      inputRef?.current?.focus();
    }
  };

  const handleTranscript = (transcript: string) => {
    const prefix = baseValueRef.current;
    const next = prefix ? `${prefix} ${transcript}` : transcript;
    onChange(next.slice(0, 2000));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        onSend();
      }
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSend) onSend();
      }}
      className={cn(
        "w-full max-w-[740px] rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface-solid)] p-3.5 shadow-[var(--shadow-floating)] transition-colors focus-within:border-[var(--color-border-strong)]",
      )}
    >
      <label htmlFor="agent-chat-input" className="sr-only">
        Message the task assistant
      </label>
      <textarea
        ref={inputRef}
        id="agent-chat-input"
        rows={1}
        maxLength={2000}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder ?? t.composerPlaceholder}
        className="max-h-36 min-h-[42px] sm:min-h-[52px] w-full resize-none bg-transparent px-1.5 py-1 text-[14.5px] leading-[1.5] text-[var(--color-ink)] placeholder:text-[var(--color-text-muted)] focus:outline-none disabled:opacity-60"
      />

      {micError ? (
        <p className="px-1.5 pt-1 text-[12px] text-[var(--color-danger)]" role="status">
          {micError}
        </p>
      ) : null}

      <div className="mt-1.5 sm:mt-2 flex items-center justify-between gap-3 px-1">
        <span className="hidden sm:inline text-[11.5px] text-[var(--color-text-muted)]">
          {micListening ? `Listening (${language.toUpperCase()})...` : t.composerHint}
        </span>
        <span className="sm:hidden text-[11.5px] text-[var(--color-text-muted)]">
          {micListening ? "Listening..." : ""}
        </span>

        <div className="flex items-center gap-2">
          <MicButton
            disabled={disabled || streaming}
            label="Voice input for agent"
            onListeningChange={handleListeningChange}
            onTranscript={handleTranscript}
            onError={setMicError}
          />

          {streaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generating"
              className="inline-flex h-10 items-center gap-1.5 rounded-[11px] bg-[var(--color-danger)] px-3.5 text-[13px] font-medium text-white shadow-xs transition-colors hover:bg-[#9E3C3C] cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              aria-label="Send message"
              className="flex h-10 w-10 items-center justify-center rounded-[11px] bg-[var(--color-navy)] text-white shadow-xs transition-colors hover:bg-[#232D49] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <ArrowUp className="h-4.5 w-4.5" strokeWidth={2.2} />
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
