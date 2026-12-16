"use client";

import * as React from "react";
import { Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { isSpeechSupported, speakText, stopSpeaking } from "@/lib/speech";
import { useWorkspace } from "@/components/layout/workspace-context";

interface SpeakerButtonProps {
  text: string;
  label?: string;
  className?: string;
}

export function SpeakerButton({ text, label = "Read aloud", className }: SpeakerButtonProps) {
  const { language, preferredVoiceURI } = useWorkspace();
  const [supported, setSupported] = React.useState(false);
  const [speaking, setSpeaking] = React.useState(false);

  React.useEffect(() => {
    setSupported(isSpeechSupported());
    return () => {
      if (speaking) {
        stopSpeaking();
      }
    };
  }, [speaking]);

  if (!supported || !text.trim()) {
    return null;
  }

  const handleToggle = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }

    speakText(text, {
      preferredLanguage: language,
      preferredVoiceURI: preferredVoiceURI || undefined,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={speaking ? "Stop reading aloud" : label}
      aria-pressed={speaking}
      title={speaking ? "Stop reading" : label}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-[10px] transition-colors cursor-pointer",
        speaking
          ? "bg-[rgba(58,100,140,0.14)] text-[var(--color-primary)]"
          : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)]",
        className,
      )}
    >
      {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
    </button>
  );
}
