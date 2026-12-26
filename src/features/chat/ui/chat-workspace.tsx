"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import type { ConversationSummary, FeedbackRating } from "@/entities/chat";
import { MaterialIcon } from "@/shared/ui";
import { AppSidebar, type SidebarUser } from "@/widgets/app-shell";

interface SourceCitation {
  id?: string;
  documentId: string;
  title: string;
  section?: string | null;
  page?: number | null;
  snippet?: string;
}

interface ChatMessage {
  id: string;
  savedMessageId?: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceCitation[];
  followUpSuggestions?: string[];
  feedback?: FeedbackRating;
  isError?: boolean;
}

type StreamEvent =
  | { type: "conversation"; conversationId: string; title: string }
  | { type: "sources"; sources: SourceCitation[] }
  | { type: "token"; content: string }
  | { type: "message_saved"; messageId: string }
  | { type: "done" }
  | { type: "error"; message: string };

interface ChatWorkspaceProps {
  user?: SidebarUser | null;
  readyDocumentCount?: number;
  forbiddenNotice?: boolean;
}

export function ChatWorkspace({
  user = null,
  readyDocumentCount = 0,
  forbiddenNotice = false,
}: ChatWorkspaceProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    null,
  );
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(
    forbiddenNotice
      ? "관리자 권한이 필요한 페이지입니다. 관리자에게 권한을 요청해 주세요."
      : null,
  );
  const [submittingFeedbackId, setSubmittingFeedbackId] = useState<string | null>(
    null,
  );

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const selectAbortRef = useRef<AbortController | null>(null);
  const messageSeqRef = useRef(0);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    async function fetchInitialConversations() {
      try {
        const response = await fetch("/api/chat/conversations");
        if (!response.ok || cancelled) return;
        const data = (await response.json()) as {
          conversations?: ConversationSummary[];
        };
        if (!cancelled && Array.isArray(data.conversations)) {
          setConversations(data.conversations);
        }
      } catch {
        // Ignore transient load error on initial mount.
      }
    }

    void fetchInitialConversations();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages]);

  function handleResetConversation() {
    selectAbortRef.current?.abort();
    setActiveConversationId(null);
    setMessages([]);
    setQuery("");
    setBannerError(null);
    setSidebarOpen(false);
  }

  async function handleSelectConversation(conversationId: string) {
    if (isSubmitting) return;
    selectAbortRef.current?.abort();
    const controller = new AbortController();
    selectAbortRef.current = controller;

    setIsLoadingHistory(true);
    setBannerError(null);
    setSidebarOpen(false);
    try {
      const response = await fetch(`/api/chat/conversations/${conversationId}`, {
        signal: controller.signal,
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(data?.error ?? "대화 내용을 불러오지 못했습니다.");
      }
      const data = (await response.json()) as {
        messages?: Array<ChatMessage & { id: string }>;
      };
      if (controller.signal.aborted) return;

      setActiveConversationId(conversationId);
      setMessages(
        (data.messages ?? []).map((msg) => ({
          ...msg,
          savedMessageId: msg.role === "assistant" ? msg.id : undefined,
        })),
      );
    } catch (error) {
      if (controller.signal.aborted) return;
      setBannerError(
        error instanceof Error
          ? error.message
          : "대화 내용을 불러오는 중 오류가 발생했습니다.",
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingHistory(false);
      }
    }
  }

  async function handleDeleteConversation(
    conversationId: string,
    title: string,
  ) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`"${title}" 대화를 영구 삭제할까요?`)
    ) {
      return;
    }

    setBannerError(null);
    try {
      const response = await fetch(`/api/chat/conversations/${conversationId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(data?.error ?? "대화를 삭제하지 못했습니다.");
      }
      setConversations((prev) => prev.filter((item) => item.id !== conversationId));
      if (activeConversationId === conversationId) {
        setActiveConversationId(null);
        setMessages([]);
      }
    } catch (error) {
      setBannerError(
        error instanceof Error
          ? error.message
          : "대화 삭제 중 오류가 발생했습니다.",
      );
    }
  }

  async function handleFeedback(message: ChatMessage, rating: FeedbackRating) {
    const targetMessageId = message.savedMessageId;
    if (!targetMessageId || submittingFeedbackId === targetMessageId) return;

    setSubmittingFeedbackId(targetMessageId);
    try {
      const response = await fetch("/api/chat/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId: targetMessageId, rating }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(data?.error ?? "피드백을 저장하지 못했습니다.");
      }
      setMessages((prev) =>
        prev.map((item) =>
          item.id === message.id ? { ...item, feedback: rating } : item,
        ),
      );
    } catch (error) {
      setBannerError(
        error instanceof Error
          ? error.message
          : "피드백 저장 중 오류가 발생했습니다.",
      );
    } finally {
      setSubmittingFeedbackId(null);
    }
  }

  async function submitQuestion(overrideQuestion?: string) {
    const question = (overrideQuestion ?? query).trim();
    if (!question || isSubmitting || !user) return;

    messageSeqRef.current += 1;
    const seq = messageSeqRef.current;
    const userMessage: ChatMessage = {
      id: `user-${seq}`,
      role: "user",
      content: question,
    };
    const assistantId = `assistant-${seq}`;
    const assistantMessage: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      sources: [],
      followUpSuggestions: [],
    };

    if (!overrideQuestion) {
      setQuery("");
    }
    setBannerError(null);
    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setIsSubmitting(true);

    let streamedSources: SourceCitation[] = [];
    let streamedAnswer = "";
    let savedMessageId: string | undefined;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          conversationId: activeConversationId ?? undefined,
        }),
      });

      if (!response.ok || !response.body) {
        const data = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(data?.error ?? "답변을 불러오지 못했습니다.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) continue;

          const event = JSON.parse(line) as StreamEvent;

          if (event.type === "conversation") {
            setActiveConversationId(event.conversationId);
            setConversations((prev) => {
              const now = new Date().toISOString();
              const exists = prev.some((c) => c.id === event.conversationId);
              if (exists) {
                return prev
                  .map((c) =>
                    c.id === event.conversationId ? { ...c, updatedAt: now } : c,
                  )
                  .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
              }
              return [
                {
                  id: event.conversationId,
                  title: event.title,
                  createdAt: now,
                  updatedAt: now,
                },
                ...prev,
              ];
            });
          } else if (event.type === "sources") {
            streamedSources = event.sources;
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantId ? { ...msg, sources: event.sources } : msg,
              ),
            );
          } else if (event.type === "token") {
            streamedAnswer += event.content;
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantId
                  ? { ...msg, content: msg.content + event.content }
                  : msg,
              ),
            );
          } else if (event.type === "message_saved") {
            savedMessageId = event.messageId;
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantId
                  ? { ...msg, savedMessageId: event.messageId }
                  : msg,
              ),
            );
          } else if (event.type === "error") {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantId
                  ? { ...msg, content: event.message, isError: true }
                  : msg,
              ),
            );
          }
        }
      }

      if (streamedSources.length > 0 && streamedAnswer) {
        const snippets = streamedSources
          .map((src) => src.snippet ?? src.title)
          .filter(Boolean);
        void fetch("/api/chat/follow-ups", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            answer: streamedAnswer,
            snippets,
            messageId: savedMessageId,
          }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data: { suggestions?: string[] } | null) => {
            if (data?.suggestions && data.suggestions.length > 0) {
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantId
                    ? { ...msg, followUpSuggestions: data.suggestions }
                    : msg,
                ),
              );
            }
          })
          .catch(() => {});
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "채팅 요청 처리 중 오류가 발생했습니다.";
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantId
            ? { ...msg, content: message, isError: true }
            : msg,
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitQuestion();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submitQuestion();
    }
  }

  const docStatusText = isLoadingHistory
    ? "대화 불러오는 중..."
    : isSubmitting
      ? "답변 생성 중..."
      : !user
        ? "로그인 필요"
        : readyDocumentCount > 0
          ? `사내 문서 ${readyDocumentCount}건 연동됨`
          : "등록된 문서 없음";

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface">
      <AppSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        user={user}
        topAction={
          <button
            type="button"
            onClick={handleResetConversation}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg border border-light-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change ease-state-change"
          >
            <MaterialIcon name="add_comment" className="text-[18px]" />
            <span>새 대화 시작</span>
          </button>
        }
        navContent={
          conversations.length > 0 ? (
            <ul className="flex flex-col gap-gutter-xs">
              {conversations.map((conversation) => {
                const isActive = conversation.id === activeConversationId;
                return (
                  <li key={conversation.id} className="group flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleSelectConversation(conversation.id)}
                      className={`flex-1 min-w-0 text-left px-gutter-sm py-gutter-xs rounded border text-body-sm font-body truncate transition-colors duration-state-change ${
                        isActive
                          ? "bg-light-primary-tint text-light-on-primary-tint border-light-primary/30 font-medium"
                          : "bg-transparent text-light-on-surface border-transparent hover:bg-light-surface-container"
                      }`}
                      title={conversation.title}
                    >
                      {conversation.title}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleDeleteConversation(
                          conversation.id,
                          conversation.title,
                        )
                      }
                      aria-label={`${conversation.title} 삭제`}
                      className="inline-flex items-center justify-center w-7 h-7 rounded text-light-on-surface-variant opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100 hover:bg-light-error-container hover:text-light-on-error-container transition-opacity"
                    >
                      <MaterialIcon name="delete" className="text-[16px]" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : undefined
        }
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-screen bg-light-surface">
        {/* Mobile Top Header (< lg) */}
        <header className="sticky top-0 z-30 lg:hidden bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="메뉴 열기"
            className="inline-flex items-center justify-center w-[44px] h-[44px] rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change ease-state-change"
          >
            <MaterialIcon name="menu" className="text-[20px]" />
          </button>

          <span className="font-title text-title-md text-light-on-surface truncate">
            사내 지식 AI
          </span>

          <button
            type="button"
            onClick={handleResetConversation}
            aria-label="새 대화 시작"
            className="inline-flex items-center justify-center w-[44px] h-[44px] rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change ease-state-change"
          >
            <MaterialIcon name="edit_square" className="text-[20px]" />
          </button>
        </header>

        {/* Desktop Subtle Context Bar */}
        <div className="hidden lg:flex items-center justify-between px-gutter-xl py-gutter-md bg-light-surface-container-lowest border-b border-light-outline-variant">
          <div className="flex items-center gap-gutter-md min-w-0">
            <span className="font-title text-title-md text-light-on-surface truncate">
              {conversations.find((c) => c.id === activeConversationId)?.title ?? "새 대화"}
            </span>
            <span className="inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-sm bg-light-surface-container-low text-light-on-surface-variant font-mono text-mono-sm border border-light-outline-variant shrink-0">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isSubmitting || isLoadingHistory
                    ? "bg-light-primary animate-pulse"
                    : readyDocumentCount > 0 && user
                      ? "bg-emerald-500"
                      : "bg-light-outline"
                }`}
                aria-hidden="true"
              />
              <span>{docStatusText}</span>
            </span>
          </div>
        </div>

        {/* Main Scrollable Chat Container */}
        <main className="flex-1 w-full max-w-4xl mx-auto px-gutter-lg lg:px-gutter-xl py-gutter-xl pb-44 flex flex-col gap-gutter-xl">
          {bannerError ? (
            <div
              role="alert"
              className="flex items-center justify-between gap-gutter-md rounded-md px-gutter-md py-gutter-sm bg-light-error-container text-light-on-error-container border border-light-error/30 text-body-sm"
            >
              <span>{bannerError}</span>
              <button
                type="button"
                aria-label="알림 닫기"
                onClick={() => setBannerError(null)}
                className="inline-flex items-center justify-center w-7 h-7 rounded hover:bg-light-error/10 shrink-0"
              >
                <MaterialIcon name="close" className="text-[16px]" />
              </button>
            </div>
          ) : null}

          {!user ? (
            <div
              role="status"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md rounded-md px-gutter-lg py-gutter-md bg-light-primary-tint/50 border border-light-primary/20 text-light-on-surface"
            >
              <p className="font-body text-body-sm">
                사내 문서 검색과 대화 이력 저장을 이용하려면 사내 계정으로 로그인해 주세요.
              </p>
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-gutter-xs min-h-[40px] px-gutter-lg py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-label-md shrink-0"
              >
                <MaterialIcon name="login" className="text-[16px]" />
                <span>로그인하기</span>
              </Link>
            </div>
          ) : null}

          {messages.length === 0 ? (
            <section
              aria-label="초기 안내 화면"
              className="flex-1 flex flex-col justify-center items-start gap-gutter-xl py-section"
            >
              <div className="flex flex-col gap-gutter-md max-w-prose">
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm bg-light-primary-tint text-light-on-primary-tint font-mono text-mono-md border border-light-primary/20 w-fit">
                  <MaterialIcon name="verified_user" className="text-[16px]" />
                  근거 기반 사내 지식 AI
                </span>
                <h1 className="font-headline text-display-md-mobile lg:text-display-md text-light-on-surface text-balance">
                  사내 규정과 업무 매뉴얼을 바로 찾아드립니다
                </h1>
                <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
                  인사·복지 규정, 보안 지침, 경비 정산 매뉴얼, 프로젝트 기술 문서
                  등 승인된 사내 문서를 바탕으로 출처와 함께 정확한 답변을
                  제공합니다. 문서에 근거가 없는 내용은 추측하지 않고 담당 부서를
                  안내합니다.
                </p>
              </div>
            </section>
          ) : (
            <section aria-label="대화 내역" className="flex flex-col gap-gutter-lg">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex flex-col gap-gutter-xs ${
                    message.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-lg px-gutter-lg py-gutter-md border ${
                      message.role === "user"
                        ? "bg-light-primary text-light-on-primary border-light-primary"
                        : message.isError
                          ? "bg-light-error-container text-light-on-error-container border-light-error/30"
                          : "bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant"
                    }`}
                  >
                    <p className="font-body text-body-md whitespace-pre-wrap break-words">
                      {message.content ||
                        (message.role === "assistant" && isSubmitting
                          ? "답변을 생성하고 있습니다..."
                          : "")}
                    </p>
                    {message.sources && message.sources.length > 0 ? (
                      <div className="mt-gutter-sm pt-gutter-sm border-t border-light-outline-variant flex flex-wrap gap-gutter-xs">
                        {message.sources.map((source, idx) => (
                          <span
                            key={source.id ?? `${source.documentId}-${idx}`}
                            className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-sm bg-light-surface-container-low text-light-on-surface-variant font-mono text-mono-sm border border-light-outline-variant"
                          >
                            <MaterialIcon name="description" className="text-[14px]" />
                            {source.title}
                            {source.section ? ` · ${source.section}` : ""}
                            {source.page ? ` p.${source.page}` : ""}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    {message.role === "assistant" &&
                    !message.isError &&
                    message.savedMessageId ? (
                      <div className="mt-gutter-sm pt-gutter-xs border-t border-light-outline-variant/60 flex items-center gap-gutter-xs">
                        <span className="font-mono text-mono-sm text-light-on-surface-variant mr-1">
                          답변 평가
                        </span>
                        <button
                          type="button"
                          disabled={submittingFeedbackId === message.savedMessageId}
                          onClick={() => void handleFeedback(message, "up")}
                          aria-label="도움이 되었어요"
                          aria-pressed={message.feedback === "up"}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-mono-sm border transition-colors ${
                            message.feedback === "up"
                              ? "bg-light-primary-tint text-light-on-primary-tint border-light-primary/40"
                              : "bg-transparent text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container-low"
                          }`}
                        >
                          <MaterialIcon name="thumb_up" className="text-[14px]" />
                        </button>
                        <button
                          type="button"
                          disabled={submittingFeedbackId === message.savedMessageId}
                          onClick={() => void handleFeedback(message, "down")}
                          aria-label="개선이 필요해요"
                          aria-pressed={message.feedback === "down"}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-mono-sm border transition-colors ${
                            message.feedback === "down"
                              ? "bg-light-error-container text-light-on-error-container border-light-error/40"
                              : "bg-transparent text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container-low"
                          }`}
                        >
                          <MaterialIcon name="thumb_down" className="text-[14px]" />
                        </button>
                      </div>
                    ) : null}
                  </div>

                  {message.role === "assistant" &&
                  message.followUpSuggestions &&
                  message.followUpSuggestions.length > 0 ? (
                    <div
                      aria-label="추천 후속 질문"
                      className="max-w-[85%] flex flex-wrap gap-gutter-xs pt-1"
                    >
                      {message.followUpSuggestions.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => void submitQuestion(suggestion)}
                          className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:border-light-primary hover:bg-light-primary-tint hover:text-light-on-primary-tint text-body-sm font-body transition-colors disabled:opacity-50"
                        >
                          <MaterialIcon name="subdirectory_arrow_right" className="text-[14px]" />
                          <span>{suggestion}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
              <div ref={messagesEndRef} className="h-2" />
            </section>
          )}
        </main>

        {/* Fixed Bottom Natural Language Input Bar */}
        <div className="sticky bottom-0 z-20 bg-light-surface/95 border-t border-light-outline-variant px-gutter-lg lg:px-gutter-xl py-gutter-md">
          <form
            onSubmit={handleSubmit}
            className="max-w-4xl mx-auto flex flex-col gap-gutter-xs"
          >
            <div className="flex items-end gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary transition-colors duration-state-change">
              <label htmlFor="chat-query-input" className="sr-only">
                사내 문서 관련 질문 입력
              </label>
              <textarea
                id="chat-query-input"
                name="question"
                rows={1}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isSubmitting || !user}
                placeholder={
                  user
                    ? "사내 규정, 매뉴얼, 프로젝트 문서에 대해 질문하세요..."
                    : "로그인 후 질문할 수 있습니다..."
                }
                className="flex-1 resize-none border-0 bg-transparent px-gutter-sm py-gutter-sm text-body-md font-body text-light-on-surface placeholder:text-light-on-surface-variant/60 focus:ring-0 focus:outline-none min-h-[44px] disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={isSubmitting || !query.trim() || !user}
                aria-label="질문 전송"
                className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] min-w-[44px] px-gutter-md lg:px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg border border-light-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change shrink-0 disabled:opacity-50"
              >
                <span className="hidden sm:inline">
                  {isSubmitting ? "전송 중" : "전송"}
                </span>
                <MaterialIcon name="send" className="text-[18px]" />
              </button>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant text-center">
              답변은 등록된 사내 승인 문서를 기반으로 생성되며, 중요한 의사결정
              전 원본 출처를 확인해 주세요.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
