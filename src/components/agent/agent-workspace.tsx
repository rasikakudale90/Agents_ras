"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Activity, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatFriendlyApiError } from "@/features/shared/api-client";
import { streamAgentChat } from "@/features/agent/stream-client";
import {
  extractClarificationCandidates,
  extractPendingConfirmation,
  extractToolOutputError,
  getToolActiveLabel,
  type ToolActivityItem,
} from "@/features/agent/tool-mapper";
import { formatDueDate } from "@/features/tasks/date-format";
import type { MessageDTO } from "@/features/conversations/types";
import {
  deleteConversationRequest,
  invalidateConversations,
  renameConversationRequest,
  useConversationDetail,
  useConversations,
} from "@/features/conversations/use-conversations";
import { useWorkspace } from "@/components/layout/workspace-context";
import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/inline-error";
import { Sheet } from "@/components/ui/sheet";
import { SpeakerButton } from "@/components/ui/speaker-button";
import { AgentActivityScribble } from "./agent-activity-scribble";
import { AgentOrbFallback, type AgentOrbState } from "./agent-orb-fallback";
import { ChatComposer } from "./chat-composer";
import { ConversationList } from "./conversation-list";
import { ActionConfirmationCard } from "./action-confirmation-card";
import { QuickPromptTiles } from "./quick-prompt-tiles";
import { ToolActivityCard } from "./tool-activity-card";
import { TraceInspectorSheet } from "./trace-inspector-sheet";

const AgentOrbScene = dynamic(() => import("./agent-orb-scene"), {
  ssr: false,
  loading: () => (
    <div aria-hidden="true" className="h-[104px] w-[104px] sm:h-[128px] sm:w-[128px]" />
  ),
});

interface LocalMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  tools: ToolActivityItem[];
  status?: "completed" | "interrupted";
}

function mapPersistedMessages(persisted: MessageDTO[]): LocalMessage[] {
  return persisted
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => {
      const text = m.parts
        .filter((p) => p.type === "text" && typeof p.text === "string")
        .map((p) => p.text ?? "")
        .join("\n");

      const tools: ToolActivityItem[] = m.parts
        .filter((p) => p.type === "tool-result" && typeof p.toolCallId === "string")
        .map((p) => {
          const toolName = p.toolName ?? "taskTool";
          const confirmation = extractPendingConfirmation(p.output);
          const outputError = extractToolOutputError(p.output);
          return {
            toolCallId: p.toolCallId!,
            toolName,
            status: confirmation
              ? "awaiting_confirmation"
              : outputError
                ? "failed"
                : "succeeded",
            output: p.output,
            errorText: outputError,
            confirmation,
          };
        });

      return {
        id: m.id,
        role: m.role as "user" | "assistant",
        text,
        tools,
        status: m.status,
      };
    });
}

export function AgentWorkspace() {
  const {
    agentAvailable,
    agentEnabled,
    appTimezone,
    t,
    setSettingsOpen,
    mobileHistoryOpen,
    setMobileHistoryOpen,
  } = useWorkspace();

  const [activeConversationId, setActiveConversationId] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<LocalMessage[]>([]);
  const [composerValue, setComposerValue] = React.useState("");
  const [streaming, setStreaming] = React.useState(false);
  const [orbState, setOrbState] = React.useState<AgentOrbState>("idle");
  const [activityLabel, setActivityLabel] = React.useState("Working");
  const [chatError, setChatError] = React.useState<string | null>(null);
  const [tracesOpen, setTracesOpen] = React.useState(false);

  const abortRef = React.useRef<AbortController | null>(null);
  const composerRef = React.useRef<HTMLTextAreaElement | null>(null);
  const timelineContainerRef = React.useRef<HTMLDivElement | null>(null);
  const shouldAutoScrollRef = React.useRef(true);

  const { data: conversationsData, isLoading: loadingConversations } =
    useConversations(agentEnabled);
  const { data: conversationDetail } = useConversationDetail(
    !streaming ? activeConversationId : null,
  );

  React.useEffect(() => {
    if (conversationDetail && !streaming) {
      setMessages(mapPersistedMessages(conversationDetail.messages));
    }
  }, [conversationDetail, streaming]);

  React.useEffect(() => {
    const el = timelineContainerRef.current;
    if (!el || !shouldAutoScrollRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, streaming]);

  const handleTimelineScroll = () => {
    const el = timelineContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 80;
  };

  const handleNewChat = () => {
    abortRef.current?.abort();
    setStreaming(false);
    setActiveConversationId(null);
    setMessages([]);
    setChatError(null);
    setOrbState("idle");
    setMobileHistoryOpen(false);
    composerRef.current?.focus();
  };

  const handleSelectConversation = (id: string) => {
    if (streaming) {
      abortRef.current?.abort();
      setStreaming(false);
    }
    setChatError(null);
    setOrbState("idle");
    setActiveConversationId(id);
    setMobileHistoryOpen(false);
  };

  const handleDeleteConversation = async (id: string) => {
    await deleteConversationRequest(id);
    if (activeConversationId === id) {
      handleNewChat();
    }
  };

  const sendMessage = async (overrideText?: string) => {
    const text = (overrideText ?? composerValue).trim();
    if (!text || streaming) return;

    setChatError(null);
    if (!overrideText) {
      setComposerValue("");
    }

    const userMsgId = `local-user-${Date.now()}`;
    const assistantMsgId = `local-assistant-${Date.now()}`;
    shouldAutoScrollRef.current = true;

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", text, tools: [] },
      { id: assistantMsgId, role: "assistant", text: "", tools: [] },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);
    setOrbState("working");
    setActivityLabel("Working");

    try {
      const result = await streamAgentChat(
        {
          message: text,
          conversationId: activeConversationId,
          signal: controller.signal,
        },
        {
          onConversationId: (cid) => {
            setActiveConversationId(cid);
          },
          onTextDelta: (fullText) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantMsgId ? { ...m, text: fullText } : m)),
            );
          },
          onToolUpdate: (tools) => {
            const running = tools.find((t) => t.status === "running");
            const awaiting = tools.find((t) => t.status === "awaiting_confirmation");
            if (running) {
              setOrbState("tool_pulse");
              setActivityLabel(getToolActiveLabel(running.toolName));
            } else if (awaiting) {
              setOrbState("awaiting_confirmation");
              setActivityLabel("Waiting for confirmation");
            } else {
              setOrbState("working");
            }

            setMessages((prev) =>
              prev.map((m) => (m.id === assistantMsgId ? { ...m, tools } : m)),
            );
          },
          onError: (errMsg) => {
            setChatError(errMsg);
            setOrbState("error");
          },
        },
      );

      if (result.aborted) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId ? { ...m, status: "interrupted" } : m,
          ),
        );
        setOrbState("idle");
      } else {
        const hasPendingConfirm = result.tools.some(
          (t) => t.status === "awaiting_confirmation",
        );
        setOrbState(hasPendingConfirm ? "awaiting_confirmation" : "completed");
        window.setTimeout(() => {
          setOrbState((curr) => (curr === "completed" ? "idle" : curr));
        }, 900);
      }

      await invalidateConversations();
    } catch (error) {
      setChatError(formatFriendlyApiError(error));
      setOrbState("error");
      // Remove empty placeholder assistant message on hard failure
      setMessages((prev) =>
        prev.filter((m) => !(m.id === assistantMsgId && !m.text && m.tools.length === 0)),
      );
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const handleQuickPrompt = (prompt: string, autoSend: boolean) => {
    if (autoSend) {
      void sendMessage(prompt);
    } else {
      setComposerValue(prompt);
      composerRef.current?.focus();
    }
  };

  if (!agentEnabled) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-6 text-center">
        <AgentOrbFallback size="md" state="idle" />
        <h1 className="mt-6 text-[22px] font-semibold text-[var(--color-ink)]">
          Agent Assistant is disabled
        </h1>
        <p className="mt-2 text-[14px] text-[var(--color-text-secondary)]">
          Enable Agent Assistant in settings when you want natural-language task help.
        </p>
        <div className="mt-5 flex items-center gap-3">
          <Button variant="navy" onClick={() => setSettingsOpen(true)}>
            Open Settings
          </Button>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-4 text-[14px] font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)]"
          >
            Go to Tasks
          </Link>
        </div>
      </div>
    );
  }

  const conversations = conversationsData?.items ?? [];
  const showWelcome = messages.length === 0 && !activeConversationId;

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      {/* Desktop Chat History Rail (mirrors reference second column) */}
      <aside
        aria-label="Conversation history"
        className="hidden lg:flex lg:w-[244px] lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--color-border)] lg:p-4 surface-glass"
      >
        <ConversationList
          conversations={conversations}
          activeId={activeConversationId}
          loading={loadingConversations}
          onSelect={handleSelectConversation}
          onNewChat={handleNewChat}
          onRename={async (id, title) => {
            await renameConversationRequest(id, title);
          }}
          onDelete={handleDeleteConversation}
        />
      </aside>

      {/* Mobile History Sheet */}
      <Sheet
        open={mobileHistoryOpen}
        onOpenChange={setMobileHistoryOpen}
        side="left"
        title="Conversations"
      >
        <ConversationList
          conversations={conversations}
          activeId={activeConversationId}
          loading={loadingConversations}
          onSelect={handleSelectConversation}
          onNewChat={handleNewChat}
          onRename={async (id, title) => {
            await renameConversationRequest(id, title);
          }}
          onDelete={handleDeleteConversation}
        />
      </Sheet>

      {/* Main Agent Canvas */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {!agentAvailable ? (
          <div className="mx-auto mt-4 w-full max-w-[740px] px-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[rgba(169,107,33,0.32)] bg-[rgba(169,107,33,0.08)] px-4 py-3 text-[13px] text-[var(--color-warning)]">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>
                  AI provider key is not configured. You can still manage all tasks in Classic mode.
                </span>
              </div>
              <Link
                href="/"
                className="font-medium underline underline-offset-2 hover:text-[var(--color-ink)]"
              >
                Open Classic Tasks
              </Link>
            </div>
          </div>
        ) : null}

        {showWelcome ? (
          /* Reference-led Welcome Composition — safe vertical centering on mobile & desktop */
          <div className="mx-auto flex min-h-0 w-full max-w-[920px] flex-1 flex-col overflow-y-auto px-4 py-4 sm:px-8">
            <div className="my-auto flex w-full flex-col items-center">
              <AgentOrbScene state={orbState} />

              <h1 className="mt-4 sm:mt-5 text-center text-[clamp(1.5rem,3.4vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-[var(--color-ink)]">
                {t.agentWelcomePrefix}
                <span className="text-[var(--color-primary)]">{t.agentWelcomeHighlight}</span>
              </h1>

              <p className="mt-2 max-w-[540px] text-center text-[13px] sm:text-[13.5px] leading-[1.45] text-[var(--color-text-secondary)]">
                {t.agentWelcomeSubtitle}
              </p>

              <div className="mt-4 sm:mt-5 flex w-full justify-center">
                <QuickPromptTiles onSelectPrompt={handleQuickPrompt} />
              </div>

              {chatError ? (
                <div className="mt-3 w-full max-w-[740px]">
                  <InlineError message={chatError} />
                </div>
              ) : null}

              <div className="mt-4 sm:mt-5 flex w-full justify-center">
                <ChatComposer
                  inputRef={composerRef}
                  value={composerValue}
                  onChange={setComposerValue}
                  onSend={() => void sendMessage()}
                  onStop={() => abortRef.current?.abort()}
                  streaming={streaming}
                />
              </div>
            </div>
          </div>
        ) : (
          /* Active Conversation Timeline */
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {/* Compact Conversation Sub-header */}
            <div className="mx-auto flex w-full max-w-[780px] shrink-0 items-center justify-between gap-3 px-4 pt-3 sm:px-6">
              <div className="flex items-center gap-3">
                <AgentOrbScene state={orbState} compact />
                {streaming ? (
                  <AgentActivityScribble active={streaming} label={activityLabel} />
                ) : (
                  <span className="text-[13px] font-medium text-[var(--color-text-secondary)]">
                    Active conversation
                  </span>
                )}
              </div>

              {activeConversationId ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setTracesOpen(true)}
                  className="h-8 text-[12px]"
                >
                  <Activity className="h-3.5 w-3.5" />
                  <span>Traces</span>
                </Button>
              ) : null}
            </div>

            {/* Messages Timeline — scrolls internally, auto-pinned to latest */}
            <div
              ref={timelineContainerRef}
              onScroll={handleTimelineScroll}
              className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6"
            >
              <div className="mx-auto flex w-full max-w-[740px] flex-col gap-4">
                {messages.map((msg, msgIndex) => {
                  const isLatestAssistant =
                    !streaming &&
                    msg.role === "assistant" &&
                    msgIndex === messages.length - 1;
                  const clarificationCandidates = isLatestAssistant
                    ? extractClarificationCandidates(msg.tools)
                    : [];

                  return (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex flex-col gap-2",
                      msg.role === "user" ? "items-end" : "items-start",
                    )}
                  >
                    {msg.tools.length > 0 ? (
                      <div className="flex w-full max-w-[600px] flex-col gap-2">
                        {msg.tools.map((tool) => (
                          <React.Fragment key={tool.toolCallId}>
                            <ToolActivityCard item={tool} />
                            {tool.confirmation ? (
                              <ActionConfirmationCard confirmation={tool.confirmation} />
                            ) : null}
                          </React.Fragment>
                        ))}
                      </div>
                    ) : null}

                    {msg.text ? (
                      <div className="flex max-w-[92%] items-end gap-1.5">
                        <div
                          className={cn(
                            "rounded-[18px] px-4 py-3 text-[14.5px] leading-[1.55] whitespace-pre-wrap break-words",
                            msg.role === "user"
                              ? "bg-[var(--color-navy)] text-white shadow-xs"
                              : "border border-[var(--color-border)] bg-[var(--color-surface-solid)] text-[var(--color-ink)] shadow-[var(--shadow-tile)]",
                          )}
                        >
                          {msg.text}
                        </div>
                        {msg.role === "assistant" && !streaming ? (
                          <SpeakerButton
                            text={msg.text}
                            label="Read assistant reply aloud"
                            className="h-8 w-8 shrink-0"
                          />
                        ) : null}
                      </div>
                    ) : null}

                    {clarificationCandidates.length >= 2 ? (
                      <div
                        aria-label="Select a matching task"
                        className="flex max-w-[600px] flex-wrap gap-1.5 pt-0.5"
                      >
                        {clarificationCandidates.map((candidate) => {
                          const dueLabel =
                            formatDueDate(candidate.dueDate, appTimezone) ?? "No due date";
                          const chipLabel = `${candidate.title} · ${candidate.priority} · ${dueLabel}`;
                          return (
                            <button
                              key={candidate.id}
                              type="button"
                              onClick={() =>
                                void sendMessage(
                                  `I mean "${candidate.title}" (${candidate.priority}, ${dueLabel}, id: ${candidate.id})`,
                                )
                              }
                              className="rounded-full border border-[var(--color-border)] bg-white px-3 py-1.5 text-left text-[12px] font-medium text-[var(--color-ink)] shadow-2xs transition hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                            >
                              {chipLabel}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}

                    {msg.status === "interrupted" ? (
                      <span className="text-[11px] text-[var(--color-text-muted)]">
                        Response stopped
                      </span>
                    ) : null}
                  </div>
                  );
                })}

                {chatError ? <InlineError message={chatError} /> : null}
              </div>
            </div>

            {/* Bottom Composer */}
            <div className="flex shrink-0 justify-center border-t border-[var(--color-border)] bg-[rgba(247,249,252,0.72)] px-4 py-3.5 backdrop-blur-sm sm:px-6">
              <ChatComposer
                inputRef={composerRef}
                value={composerValue}
                onChange={setComposerValue}
                onSend={() => void sendMessage()}
                onStop={() => abortRef.current?.abort()}
                streaming={streaming}
              />
            </div>
          </div>
        )}
      </div>

      <TraceInspectorSheet
        open={tracesOpen}
        onOpenChange={setTracesOpen}
        conversationId={activeConversationId}
      />
    </div>
  );
}
