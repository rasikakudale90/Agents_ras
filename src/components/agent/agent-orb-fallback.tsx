"use client";

import { cn } from "@/lib/utils";

export type AgentOrbState =
  | "idle"
  | "working"
  | "tool_pulse"
  | "awaiting_confirmation"
  | "completed"
  | "error";

interface AgentOrbFallbackProps {
  size?: "sm" | "md" | "lg";
  state?: AgentOrbState;
  className?: string;
}

export function AgentOrbFallback({
  size = "lg",
  state = "idle",
  className,
}: AgentOrbFallbackProps) {
  const dimensions =
    size === "sm"
      ? "h-10 w-10"
      : size === "md"
        ? "h-[84px] w-[84px]"
        : "h-[88px] w-[88px] sm:h-[126px] sm:w-[126px]";

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex items-center justify-center rounded-full transition-transform duration-300",
        dimensions,
        state === "working" && "scale-[1.03]",
        state === "tool_pulse" && "scale-[1.06]",
        className,
      )}
      style={{
        background: "var(--gradient-orb-fallback)",
        boxShadow: "var(--shadow-orb)",
      }}
    >
      <div
        className="pointer-events-none absolute inset-[8%] rounded-full opacity-55"
        style={{
          background:
            "radial-gradient(circle at 28% 22%, rgba(255,255,255,0.65) 0%, transparent 45%)",
        }}
      />
    </div>
  );
}
