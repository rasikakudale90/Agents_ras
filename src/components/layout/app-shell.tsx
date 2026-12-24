"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import useSWR from "swr";
import { CheckSquare, CircleDot, Globe, History, LogOut, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { LANGUAGE_OPTIONS, type AppLanguage } from "@/lib/i18n";
import { isSpeechSupported, speakText } from "@/lib/speech";
import { apiFetch } from "@/features/shared/api-client";
import { Dialog } from "@/components/ui/dialog";
import { useWorkspace } from "./workspace-context";

interface HealthResponse {
  status: "ok" | "degraded";
  database: "connected" | "unavailable";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    agentAvailable,
    currentUser,
    agentEnabled,
    setAgentEnabled,
    language,
    setLanguage,
    preferredVoiceURI,
    setPreferredVoiceURI,
    t,
    settingsOpen,
    setSettingsOpen,
    setMobileHistoryOpen,
    appTimezone,
  } = useWorkspace();

  const [voices, setVoices] = React.useState<SpeechSynthesisVoice[]>([]);
  const [signingOut, setSigningOut] = React.useState(false);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setSettingsOpen(false);
      router.push("/login");
      router.refresh();
    }
  };

  React.useEffect(() => {
    if (!isSpeechSupported()) return;
    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices();
      const relevant = all.filter((v) =>
        /^(en|hi|mr)/i.test(v.lang),
      );
      setVoices(relevant.length > 0 ? relevant : all);
    };
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
    };
  }, []);

  const { data: health } = useSWR<HealthResponse>(
    "/api/health",
    (url: string) => apiFetch<HealthResponse>(url),
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );

  const isAgentRoute = pathname.startsWith("/agent");
  const isTasksRoute = !isAgentRoute;

  const handleToggleAgent = (next: boolean) => {
    setAgentEnabled(next);
    if (!next && isAgentRoute) {
      router.push("/");
    }
  };

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden lg:flex-row">
      {/* Desktop slim left icon rail (mirrors reference left rail) */}
      <aside
        aria-label="Primary workspace navigation"
        className="hidden lg:flex lg:w-[68px] lg:shrink-0 lg:flex-col lg:items-center lg:justify-between lg:border-r lg:border-[var(--color-border)] lg:py-4 surface-glass"
      >
        <div className="flex flex-col items-center gap-5">
          {/* Brand wordmark mark */}
          <Link
            href="/"
            aria-label="Niyojan home"
            title="Niyojan"
            className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--color-navy)] text-white shadow-xs transition-transform duration-150 hover:scale-[1.03]"
          >
            <CheckSquare className="h-4.5 w-4.5" strokeWidth={2} />
          </Link>

          <nav className="flex flex-col items-center gap-2" aria-label="Workspace modes">
            <Link
              href="/"
              aria-label="Classic Tasks"
              aria-current={isTasksRoute ? "page" : undefined}
              title="Tasks"
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-[12px] transition-colors duration-150",
                isTasksRoute
                  ? "bg-[var(--color-navy)] text-white shadow-xs"
                  : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)]",
              )}
            >
              <CheckSquare className="h-[18px] w-[18px]" strokeWidth={1.9} />
            </Link>

            {agentEnabled ? (
              <Link
                href="/agent"
                aria-label="Agent Assistant"
                aria-current={isAgentRoute ? "page" : undefined}
                title="Agent"
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-[12px] transition-colors duration-150",
                  isAgentRoute
                    ? "bg-[var(--color-navy)] text-white shadow-xs"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)]",
                )}
              >
                <CircleDot className="h-[18px] w-[18px]" strokeWidth={1.9} />
              </Link>
            ) : null}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Workspace settings"
            title="Settings"
            className="flex h-11 w-11 items-center justify-center rounded-[12px] text-[var(--color-text-secondary)] transition-colors duration-150 hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)] cursor-pointer"
          >
            <Settings2 className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
            aria-label="Sign out"
            title="Sign out"
            className="flex h-11 w-11 items-center justify-center rounded-[12px] text-[var(--color-text-secondary)] transition-colors duration-150 hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-danger)] disabled:opacity-50 cursor-pointer"
          >
            <LogOut className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Slim top utility bar */}
        <header className="flex h-[54px] sm:h-[58px] shrink-0 items-center justify-between gap-2 border-b border-[var(--color-border)] px-3 sm:px-6 surface-glass">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            {isAgentRoute ? (
              <button
                type="button"
                onClick={() => setMobileHistoryOpen(true)}
                aria-label="Open conversation history"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-solid)] text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)] lg:hidden cursor-pointer"
              >
                <History className="h-4 w-4" />
              </button>
            ) : null}
            <span className="truncate text-[18px] sm:text-[20px] font-semibold tracking-[-0.02em] text-[var(--color-navy)]">
              Niyojan
            </span>
            <span className="hidden sm:inline-block rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--color-text-secondary)]">
              {isAgentRoute ? t.modeAgentic : t.modeClassic}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Multilingual selector (EN / Hindi / Marathi / Hinglish / Minglish) */}
            <label className="flex items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-2 py-1 text-[11.5px] sm:text-[12px] text-[var(--color-ink)]">
              <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
              <span className="sr-only">Language</span>
              <select
                aria-label="Select language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                className="max-w-[66px] sm:max-w-none bg-transparent text-[11.5px] sm:text-[12px] font-medium text-[var(--color-ink)] focus:outline-none cursor-pointer"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.shortLabel}
                  </option>
                ))}
              </select>
            </label>

            {/* Visible AI Agent Mode enable/disable switch */}
            <div className="flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-2 py-1">
              <span className="text-[11.5px] sm:text-[12px] font-medium text-[var(--color-ink)]">
                <span className="sm:hidden">AI</span>
                <span className="hidden sm:inline">{t.aiAgentLabel}</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={agentEnabled}
                aria-label="Toggle AI Agent mode"
                onClick={() => handleToggleAgent(!agentEnabled)}
                className={cn(
                  "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer",
                  agentEnabled ? "bg-[var(--color-navy)]" : "bg-[rgba(43,55,89,0.22)]",
                )}
              >
                <span
                  className={cn(
                    "inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform",
                    agentEnabled ? "translate-x-[18px]" : "translate-x-[3px]",
                  )}
                />
              </button>
            </div>

            <div
              className="hidden sm:flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-text-secondary)]"
              title={`Timezone: ${appTimezone}`}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  health?.database === "unavailable"
                    ? "bg-[var(--color-danger)]"
                    : "bg-[var(--color-success)]",
                )}
                aria-hidden="true"
              />
              <span>{health?.database === "unavailable" ? "DB offline" : "Ready"}</span>
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
              className="flex h-9 w-9 items-center justify-center rounded-[10px] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)] lg:hidden cursor-pointer"
            >
              <Settings2 className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Workspace body */}
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</main>

        {/* Mobile bottom navigation (flex child so it never overlaps composer or tasks) */}
        <nav
          aria-label="Mobile workspace navigation"
          className="flex h-[58px] shrink-0 items-center justify-around border-t border-[var(--color-border)] px-4 pb-[env(safe-area-inset-bottom)] surface-glass lg:hidden"
        >
          <Link
            href="/"
            aria-current={isTasksRoute ? "page" : undefined}
            className={cn(
              "flex min-h-[44px] min-w-[96px] items-center justify-center gap-2 rounded-[12px] px-3 text-[13px] font-medium transition-colors",
              isTasksRoute
                ? "bg-[var(--color-navy)] text-white"
                : "text-[var(--color-text-secondary)] hover:text-[var(--color-ink)]",
            )}
          >
            <CheckSquare className="h-4 w-4" />
            <span>{t.navTasks}</span>
          </Link>

          {agentEnabled ? (
            <Link
              href="/agent"
              aria-current={isAgentRoute ? "page" : undefined}
              className={cn(
                "flex min-h-[44px] min-w-[96px] items-center justify-center gap-2 rounded-[12px] px-3 text-[13px] font-medium transition-colors",
                isAgentRoute
                  ? "bg-[var(--color-navy)] text-white"
                  : "text-[var(--color-text-secondary)] hover:text-[var(--color-ink)]",
              )}
            >
              <CircleDot className="h-4 w-4" />
              <span>{t.navAgent}</span>
            </Link>
          ) : null}
        </nav>
      </div>

      {/* Minimal Settings Dialog (Agent toggle + status only) */}
      <Dialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        title="Niyojan Settings"
        description="Configure assistant availability for your Niyojan workspace."
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-soft)] p-4">
            <div>
              <p className="text-[14px] font-medium text-[var(--color-ink)]">Agent Assistant</p>
              <p className="mt-0.5 text-[12px] text-[var(--color-text-secondary)]">
                Optional natural-language task mode. Classic Tasks always remains available.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={agentEnabled}
              aria-label="Enable Agent Assistant"
              onClick={() => handleToggleAgent(!agentEnabled)}
              className={cn(
                "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer",
                agentEnabled ? "bg-[var(--color-navy)]" : "bg-[rgba(43,55,89,0.22)]",
              )}
            >
              <span
                className={cn(
                  "inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform",
                  agentEnabled ? "translate-x-6" : "translate-x-1",
                )}
              />
            </button>
          </div>

          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-4 text-[13px]">
            <label
              htmlFor="speaker-voice-select"
              className="block text-[13px] font-medium text-[var(--color-ink)]"
            >
              Read-Aloud Voice
            </label>
            <p className="mt-0.5 text-[12px] text-[var(--color-text-secondary)]">
              Auto-selects your device&apos;s best Indian / Hindi / Marathi voice.
            </p>
            <div className="mt-2 flex items-center gap-2">
              <select
                id="speaker-voice-select"
                value={preferredVoiceURI}
                onChange={(e) => setPreferredVoiceURI(e.target.value)}
                className="h-9 min-w-0 flex-1 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white px-2.5 text-[13px] text-[var(--color-ink)] focus:border-[var(--color-border-focus)] focus:outline-none"
              >
                <option value="">Auto (Best Indian voice)</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  speakText("Suresh sir ke sath dinner at 8pm", {
                    preferredLanguage: language,
                    preferredVoiceURI: preferredVoiceURI || undefined,
                  })
                }
                className="h-9 shrink-0 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-3 text-[12px] font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
              >
                Test
              </button>
            </div>
          </div>

          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-4 text-[13px]">
            <div className="flex items-center justify-between">
              <span className="text-[var(--color-text-secondary)]">AI Provider</span>
              <span
                className={cn(
                  "font-medium",
                  agentAvailable ? "text-[var(--color-success)]" : "text-[var(--color-warning)]",
                )}
              >
                {agentAvailable ? "Configured" : "Not configured"}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[var(--color-text-secondary)]">Display Timezone</span>
              <span className="font-mono text-[12px] text-[var(--color-ink)]">{appTimezone}</span>
            </div>
          </div>

          {currentUser ? (
            <div className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-soft)] p-4">
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-medium text-[var(--color-ink)]">
                  {currentUser.name}
                </p>
                <p className="truncate text-[12px] text-[var(--color-text-secondary)]">
                  {currentUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                disabled={signingOut}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-3 text-[12.5px] font-medium text-[var(--color-danger)] hover:bg-[var(--color-surface-hover)] disabled:opacity-50 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{signingOut ? "Signing out..." : "Sign out"}</span>
              </button>
            </div>
          ) : null}
        </div>
      </Dialog>
    </div>
  );
}
