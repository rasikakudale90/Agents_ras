"use client";

import * as React from "react";
import gsap from "gsap";
import { cn } from "@/lib/utils";

interface AgentActivityScribbleProps {
  active: boolean;
  label: string;
  className?: string;
}

export function AgentActivityScribble({
  active,
  label,
  className,
}: AgentActivityScribbleProps) {
  const pathRef1 = React.useRef<SVGPathElement>(null);
  const pathRef2 = React.useRef<SVGPathElement>(null);

  React.useEffect(() => {
    const p1 = pathRef1.current;
    const p2 = pathRef2.current;
    if (!p1 || !p2) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches || !active) {
      gsap.killTweensOf([p1, p2]);
      gsap.set([p1, p2], { strokeDashoffset: 0 });
      return;
    }

    const len1 = p1.getTotalLength();
    const len2 = p2.getTotalLength();
    gsap.set(p1, { strokeDasharray: len1, strokeDashoffset: len1 });
    gsap.set(p2, { strokeDasharray: len2, strokeDashoffset: len2 });

    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.15 });
    tl.to(p1, { strokeDashoffset: 0, duration: 0.7, ease: "power2.inOut" })
      .to(p2, { strokeDashoffset: 0, duration: 0.5, ease: "power2.out" }, "-=0.25")
      .to([p1, p2], { opacity: 0.35, duration: 0.25 })
      .set(p1, { strokeDashoffset: len1, opacity: 1 })
      .set(p2, { strokeDashoffset: len2, opacity: 1 });

    return () => {
      tl.kill();
    };
  }, [active]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)]/90 px-3 py-1.5 text-[12px] font-medium text-[var(--color-text-secondary)] shadow-2xs",
        className,
      )}
    >
      <svg
        aria-hidden="true"
        width="28"
        height="14"
        viewBox="0 0 28 14"
        fill="none"
        className="shrink-0"
      >
        <path
          ref={pathRef1}
          d="M2 9.5C5.2 3.2 9.4 3.4 12.1 8.5C14.7 13.4 18.8 3.6 26 6.2"
          stroke="#3A648C"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          ref={pathRef2}
          d="M6 11.2C11.5 11.8 18.2 9.8 23.5 10.6"
          stroke="#A8D1E5"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <span>{label}</span>
    </div>
  );
}
