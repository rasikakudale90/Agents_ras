"use client";

import * as React from "react";
import { Mic, MicOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { isVoiceInputSupported, startVoiceInput, type VoiceInputSession } from "@/lib/speech";
import { useWorkspace } from "@/components/layout/workspace-context";

interface MicButtonProps {
  onTranscript: (transcript: string, isFinal: boolean) => void;
  onListeningChange?: (listening: boolean) => void;
  onError?: (message: string) => void;
  disabled?: boolean;
  label?: string;
  showLabel?: boolean;
  className?: string;
}

export function MicButton({
  onTranscript,
  onListeningChange,
  onError,
  disabled = false,
  label = "Voice input",
  showLabel = false,
  className,
}: MicButtonProps) {
  const { language } = useWorkspace();
  const [supported, setSupported] = React.useState(false);
  const [listening, setListening] = React.useState(false);
  const sessionRef = React.useRef<VoiceInputSession | null>(null);

  React.useEffect(() => {
    setSupported(isVoiceInputSupported());
    return () => {
      sessionRef.current?.abort();
      sessionRef.current = null;
    };
  }, []);

  const updateListening = (next: boolean) => {
    setListening(next);
    onListeningChange?.(next);
  };

  const handleToggle = () => {
    if (disabled) return;

    if (listening) {
      sessionRef.current?.stop();
      sessionRef.current = null;
      updateListening(false);
      return;
    }

    const session = startVoiceInput({
      preferredLanguage: language,
      onStart: () => updateListening(true),
      onTranscript: (text, isFinal) => {
        onTranscript(text, isFinal);
      },
      onError: (msg) => {
        onError?.(msg);
      },
      onEnd: () => {
        sessionRef.current = null;
        updateListening(false);
      },
    });

    sessionRef.current = session;
  };

  if (!supported) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={disabled}
      aria-label={listening ? "Stop voice input" : label}
      aria-pressed={listening}
      title={listening ? "Stop listening" : label}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-[11px] border transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40",
        showLabel ? "h-10 px-3 text-[13px] font-medium" : "h-10 w-10",
        listening
          ? "border-[var(--color-danger)] bg-[rgba(181,71,71,0.12)] text-[var(--color-danger)] animate-pulse"
          : "border-[var(--color-border)] bg-[var(--color-surface-solid)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)]",
        className,
      )}
    >
      {listening ? (
        <MicOff className="h-4 w-4 shrink-0" />
      ) : (
        <Mic className="h-4 w-4 shrink-0" />
      )}
      {showLabel ? <span>{listening ? "Listening..." : label}</span> : null}
    </button>
  );
}
