"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  side?: "left" | "bottom" | "right";
  children: React.ReactNode;
  className?: string;
}

export function Sheet({
  open,
  onOpenChange,
  title,
  side = "left",
  children,
  className,
}: SheetProps) {
  const titleId = React.useId();

  React.useEffect(() => {
    if (!open) return;
    const prevActive = document.activeElement as HTMLElement | null;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      prevActive?.focus?.();
    };
  }, [open, onOpenChange]);

  const positionClasses =
    side === "bottom"
      ? "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-[24px] border-t"
      : side === "right"
        ? "inset-y-0 right-0 w-[min(88vw,340px)] border-l"
        : "inset-y-0 left-0 w-[min(86vw,300px)] border-r";

  const motionProps =
    side === "bottom"
      ? { initial: { y: "100%" }, animate: { y: 0 }, exit: { y: "100%" } }
      : side === "right"
        ? { initial: { x: "100%" }, animate: { x: 0 }, exit: { x: "100%" } }
        : { initial: { x: "-100%" }, animate: { x: 0 }, exit: { x: "-100%" } };

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => onOpenChange(false)}
            className="fixed inset-0 bg-[#050B18]/28 backdrop-blur-[2px]"
            aria-hidden="true"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            {...motionProps}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              "fixed z-10 flex flex-col border-[var(--color-border)] bg-[var(--color-surface-solid)] p-4 shadow-[var(--shadow-floating)]",
              positionClasses,
              className,
            )}
          >
            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
              <h2 id={titleId} className="text-[15px] font-semibold text-[var(--color-ink)]">
                {title}
              </h2>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close panel"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 flex-1 overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
