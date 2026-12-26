"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import { MaterialIcon } from "@/shared/ui";
import { AppSidebar } from "@/widgets/app-shell";

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024;
const SUPPORTED_EXTENSIONS = [".pdf", ".docx", ".md", ".txt"];

type UploadTab = "file" | "url" | "text";

interface AdminDocumentItem {
  id: string;
  title: string;
  category: string;
  department: string;
  version: string;
  sourceType: string;
  status: "pending" | "processing" | "ready" | "failed";
  referenceDate: string;
  errorMessage?: string | null;
  createdAt: string;
}

interface AdminDocumentDetail extends AdminDocumentItem {
  chunks: Array<{
    id: string;
    chunkIndex: number;
    content: string;
    section: string | null;
    page: number | null;
  }>;
}

interface VerifyMatch {
  id: string;
  document_id: string;
  title: string;
  content: string;
  section?: string | null;
  page?: number | null;
  similarity: number;
}

export interface AdminWorkspaceUser {
  email: string;
  role: "admin" | "employee";
  department: string | null;
}

interface AdminDocumentsWorkspaceProps {
  user?: AdminWorkspaceUser | null;
}

const STATUS_META: Record<
  AdminDocumentItem["status"],
  { label: string; className: string }
> = {
  ready: {
    label: "반영 완료",
    className: "bg-success-container text-on-success-container",
  },
  processing: {
    label: "임베딩 처리 중",
    className: "bg-info-container text-on-info-container",
  },
  pending: {
    label: "대기 중",
    className: "bg-light-surface-container text-light-on-surface-variant",
  },
  failed: {
    label: "실패",
    className: "bg-light-error-container text-light-on-error-container",
  },
};

export function AdminDocumentsWorkspace({ user }: AdminDocumentsWorkspaceProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<UploadTab>("file");

  // Upload form state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceText, setSourceText] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [versionInput, setVersionInput] = useState("1.0");
  const [isRegistering, setIsRegistering] = useState(false);
  const [registerMessage, setRegisterMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Instant verify state
  const [testQuery, setTestQuery] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyMatches, setVerifyMatches] = useState<VerifyMatch[] | null>(null);

  // Document list state
  const [documents, setDocuments] = useState<AdminDocumentItem[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(true);
  const [docsError, setDocsError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Document viewer modal state
  const [selectedDoc, setSelectedDoc] = useState<AdminDocumentDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  async function handleOpenDocument(id: string) {
    setIsLoadingDetail(true);
    setDetailError(null);
    setSelectedDoc(null);
    try {
      const response = await fetch(`/api/admin/documents/${id}`, {
        cache: "no-store",
      });
      const data = (await response.json().catch(() => null)) as
        | { document?: AdminDocumentDetail; error?: string }
        | null;
      if (!response.ok || !data?.document) {
        throw new Error(data?.error ?? "문서 내용을 불러오지 못했습니다.");
      }
      setSelectedDoc(data.document);
    } catch (error) {
      setDetailError(
        error instanceof Error
          ? error.message
          : "문서 상세 조회 중 오류가 발생했습니다.",
      );
    } finally {
      setIsLoadingDetail(false);
    }
  }

  const loadDocuments = useCallback(async () => {
    setIsLoadingDocs(true);
    setDocsError(null);
    try {
      const response = await fetch("/api/admin/documents", {
        cache: "no-store",
      });
      const data = (await response.json().catch(() => null)) as
        | { documents?: AdminDocumentItem[]; error?: string }
        | null;
      if (!response.ok) {
        throw new Error(data?.error ?? "문서 목록을 불러오지 못했습니다.");
      }
      setDocuments(data?.documents ?? []);
    } catch (error) {
      setDocsError(
        error instanceof Error
          ? error.message
          : "문서 목록 조회 중 오류가 발생했습니다.",
      );
    } finally {
      setIsLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitialDocuments() {
      try {
        const response = await fetch("/api/admin/documents", {
          cache: "no-store",
        });
        const data = (await response.json().catch(() => null)) as
          | { documents?: AdminDocumentItem[]; error?: string }
          | null;
        if (cancelled) return;
        if (!response.ok) {
          throw new Error(data?.error ?? "문서 목록을 불러오지 못했습니다.");
        }
        setDocuments(data?.documents ?? []);
      } catch (error) {
        if (cancelled) return;
        setDocsError(
          error instanceof Error
            ? error.message
            : "문서 목록 조회 중 오류가 발생했습니다.",
        );
      } finally {
        if (!cancelled) {
          setIsLoadingDocs(false);
        }
      }
    }

    void fetchInitialDocuments();

    return () => {
      cancelled = true;
    };
  }, []);

  const counts = useMemo(() => {
    let ready = 0;
    let processing = 0;
    let failed = 0;
    for (const doc of documents) {
      if (doc.status === "ready") ready += 1;
      else if (doc.status === "processing" || doc.status === "pending") {
        processing += 1;
      } else if (doc.status === "failed") failed += 1;
    }
    return { total: documents.length, ready, processing, failed };
  }, [documents]);

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      if (q) {
        const matchesQuery =
          doc.title.toLowerCase().includes(q) ||
          doc.department.toLowerCase().includes(q) ||
          doc.category.toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }
      if (categoryFilter !== "all" && doc.category !== categoryFilter) {
        return false;
      }
      if (statusFilter === "done" && doc.status !== "ready") return false;
      if (
        statusFilter === "processing" &&
        doc.status !== "processing" &&
        doc.status !== "pending"
      ) {
        return false;
      }
      if (statusFilter === "failed" && doc.status !== "failed") return false;
      return true;
    });
  }, [documents, searchQuery, categoryFilter, statusFilter]);

  async function handleRegisterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRegisterMessage(null);
    setIsRegistering(true);

    try {
      const referenceDate = new Date().toISOString().slice(0, 10);
      const version = versionInput.trim() || "1.0";
      let response: Response;

      if (activeTab === "file") {
        if (!selectedFile) {
          throw new Error("업로드할 파일을 선택해 주세요.");
        }
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("title", title.trim() || selectedFile.name);
        formData.append("category", category);
        formData.append("department", "all");
        formData.append("version", version);
        formData.append("referenceDate", referenceDate);

        response = await fetch("/api/admin/documents", {
          method: "POST",
          body: formData,
        });
      } else {
        response = await fetch("/api/admin/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sourceType: activeTab,
            url: activeTab === "url" ? sourceUrl.trim() : undefined,
            content: activeTab === "text" ? sourceText.trim() : undefined,
            title: title.trim(),
            category,
            department: "all",
            version,
            referenceDate,
          }),
        });
      }

      const data = (await response.json().catch(() => null)) as
        | { chunkCount?: number; error?: string }
        | null;

      if (!response.ok) {
        throw new Error(data?.error ?? "문서 등록에 실패했습니다.");
      }

      setRegisterMessage({
        type: "success",
        text: `문서가 등록되어 임베딩이 완료되었습니다.${
          typeof data?.chunkCount === "number" ? ` (청크 ${data.chunkCount}개)` : ""
        }`,
      });
      setSelectedFile(null);
      setSourceUrl("");
      setSourceText("");
      setTitle("");
      await loadDocuments();
    } catch (error) {
      setRegisterMessage({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "문서 등록 중 오류가 발생했습니다.",
      });
    } finally {
      setIsRegistering(false);
    }
  }

  async function handleVerifySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = testQuery.trim();
    if (!question) {
      setVerifyError("테스트 질문을 입력해 주세요.");
      return;
    }

    setVerifyError(null);
    setIsVerifying(true);
    try {
      const response = await fetch("/api/admin/documents/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = (await response.json().catch(() => null)) as
        | { matches?: VerifyMatch[]; error?: string }
        | null;
      if (!response.ok) {
        throw new Error(data?.error ?? "테스트 질의 실행에 실패했습니다.");
      }
      setVerifyMatches(data?.matches ?? []);
    } catch (error) {
      setVerifyError(
        error instanceof Error
          ? error.message
          : "즉시 검증 검색 중 오류가 발생했습니다.",
      );
      setVerifyMatches(null);
    } finally {
      setIsVerifying(false);
    }
  }

  function handleSelectFile(file: File | null) {
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const lower = file.name.toLowerCase();
    if (!SUPPORTED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      setRegisterMessage({
        type: "error",
        text: "지원 형식은 PDF, Word(.docx), Markdown(.md), 텍스트(.txt)입니다.",
      });
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setRegisterMessage({
        type: "error",
        text: "파일 크기는 최대 50MB까지 업로드할 수 있습니다.",
      });
      return;
    }
    setRegisterMessage(null);
    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, ""));
    }
  }

  function handleFileDragOver(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!isDraggingFile) setIsDraggingFile(true);
  }

  function handleFileDragLeave(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingFile(false);
  }

  function handleFileDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingFile(false);
    const file = event.dataTransfer.files?.[0] ?? null;
    handleSelectFile(file);
  }

  async function handleDeleteDocument(id: string, docTitle: string) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`"${docTitle}" 문서와 임베딩 데이터를 영구 삭제할까요?`)
    ) {
      return;
    }
    setDeletingId(id);
    try {
      const response = await fetch(`/api/admin/documents/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(data?.error ?? "문서 삭제에 실패했습니다.");
      }
      setDocuments((prev) => prev.filter((doc) => doc.id !== id));
    } catch (error) {
      setDocsError(
        error instanceof Error
          ? error.message
          : "문서 삭제 중 오류가 발생했습니다.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface">
      <AppSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        user={user ?? null}
        navContent={
          <div className="px-gutter-sm py-gutter-md">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              사내 지식 문서를 등록하고 벡터 검색 품질을 즉시 검증할 수 있습니다.
            </p>
          </div>
        }
        topAction={
          <Link
            href="/"
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg border border-light-outline-variant hover:border-light-primary hover:bg-light-primary-tint hover:text-light-on-primary-tint transition-colors duration-state-change ease-state-change"
          >
            <MaterialIcon name="arrow_back" className="text-[18px]" />
            <span>채팅으로 돌아가기</span>
          </Link>
        }
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-screen bg-light-surface">
        {/* Mobile Top Header (< lg) */}
        <header className="sticky top-0 z-30 lg:hidden bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="메뉴 열기"
            className="inline-flex items-center justify-center w-[44px] h-[44px] rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <MaterialIcon name="menu" className="text-[20px]" />
          </button>

          <span className="font-title text-title-md text-light-on-surface truncate">
            사내 지식 문서 관리
          </span>

          <Link
            href="/"
            aria-label="채팅 화면으로 돌아가기"
            className="inline-flex items-center justify-center w-[44px] h-[44px] rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <MaterialIcon name="chat" className="text-[20px]" />
          </Link>
        </header>

        {/* Main Admin Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-gutter-lg lg:px-gutter-xl py-gutter-xl flex flex-col gap-gutter-xl">
          {/* Top Summary & Back Header */}
          <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-lg pb-gutter-lg border-b border-light-outline-variant">
            <div className="flex flex-col gap-gutter-sm">
              <h1 className="font-headline text-headline-lg text-light-on-surface">
                사내 지식 문서 관리
              </h1>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="inline-flex items-center gap-1.5 px-gutter-sm py-gutter-xs rounded-sm bg-light-primary-tint text-light-on-primary-tint font-mono text-mono-md tabular-nums border border-light-primary/20">
                  전체 등록 문서 {counts.total}건
                </span>
                <span className="inline-flex items-center gap-1.5 px-gutter-sm py-gutter-xs rounded-sm bg-success-container text-on-success-container font-mono text-mono-sm tabular-nums">
                  반영 완료 {counts.ready}건
                </span>
                <span className="inline-flex items-center gap-1.5 px-gutter-sm py-gutter-xs rounded-sm bg-info-container text-on-info-container font-mono text-mono-sm tabular-nums">
                  임베딩 처리 중 {counts.processing}건
                </span>
                <span className="inline-flex items-center gap-1.5 px-gutter-sm py-gutter-xs rounded-sm bg-light-error-container text-light-on-error-container font-mono text-mono-sm tabular-nums">
                  실패 {counts.failed}건
                </span>
              </div>
            </div>

            <Link
              href="/"
              className="hidden lg:inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg border border-light-outline-variant hover:border-light-primary hover:bg-light-primary-tint hover:text-light-on-primary-tint transition-colors duration-state-change shrink-0"
            >
              <MaterialIcon name="chat" className="text-[18px]" />
              <span>채팅 화면으로 돌아가기</span>
            </Link>
          </section>

          {/* Section 1: Document Registration + Instant Verification */}
          <section
            aria-label="문서 등록 및 즉시 검증"
            className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start"
          >
            {/* Left: Document Upload & Metadata Form */}
            <div className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  신규 문서 등록
                </h2>

                <div
                  role="tablist"
                  aria-label="문서 입력 방식"
                  className="inline-flex p-1 rounded bg-light-surface-container-low border border-light-outline-variant self-start sm:self-auto"
                >
                  {(
                    [
                      { id: "file", label: "파일 업로드" },
                      { id: "url", label: "URL 연동" },
                      { id: "text", label: "텍스트 입력" },
                    ] as const
                  ).map((tab) => {
                    const selected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => {
                          setActiveTab(tab.id);
                          setRegisterMessage(null);
                        }}
                        className={`px-gutter-md py-gutter-xs rounded-sm font-label text-label-md transition-colors duration-state-change ${
                          selected
                            ? "bg-light-primary text-light-on-primary"
                            : "text-light-on-surface-variant hover:text-light-on-surface"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Document Source + Metadata Form */}
              <form
                onSubmit={handleRegisterSubmit}
                className="flex flex-col gap-gutter-lg"
              >
                {activeTab === "file" && (
                  <div className="flex flex-col gap-gutter-sm">
                    <label
                      htmlFor="doc-file-input"
                      onDragEnter={handleFileDragOver}
                      onDragOver={handleFileDragOver}
                      onDragLeave={handleFileDragLeave}
                      onDrop={handleFileDrop}
                      className={`cursor-pointer rounded-md border-2 border-dashed p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-sm transition-colors duration-state-change ${
                        isDraggingFile
                          ? "border-light-primary bg-light-primary-tint/40"
                          : "border-light-outline-variant bg-light-surface-container-low/60 hover:border-light-primary hover:bg-light-primary-tint/30"
                      }`}
                    >
                      <span className="w-11 h-11 rounded bg-light-primary-tint text-light-on-primary-tint flex items-center justify-center">
                        <MaterialIcon name="upload_file" className="text-[24px]" />
                      </span>
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-lg text-light-on-surface">
                          {selectedFile ? (
                            selectedFile.name
                          ) : (
                            <>
                              <span className="hidden sm:inline">
                                여기에 파일을 드래그 앤 드롭하거나 클릭하여 선택하세요
                              </span>
                              <span className="sm:hidden">
                                탭하여 업로드할 문서를 선택하세요
                              </span>
                            </>
                          )}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          지원 형식: PDF, Word(.docx), Markdown(.md), 텍스트(.txt) · 최대 50MB
                        </span>
                      </div>
                      <input
                        id="doc-file-input"
                        name="file"
                        type="file"
                        accept=".pdf,.docx,.md,.txt"
                        onChange={(e) => {
                          handleSelectFile(e.target.files?.[0] ?? null);
                        }}
                        className="sr-only"
                      />
                    </label>
                  </div>
                )}

                {activeTab === "url" && (
                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="doc-url-input"
                      className="flex flex-col gap-gutter-xs w-full"
                    >
                      <span className="font-label text-label-md text-light-on-surface">
                        문서 URL (http/https 공개 주소)
                      </span>
                      <input
                        id="doc-url-input"
                        name="url"
                        type="url"
                        required
                        value={sourceUrl}
                        onChange={(e) => setSourceUrl(e.target.value)}
                        placeholder="https://docs.example.com/policy"
                        className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface font-body text-body-md border border-light-outline-variant placeholder:text-light-on-surface-variant/60 focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                      />
                    </label>
                  </div>
                )}

                {activeTab === "text" && (
                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="doc-text-input"
                      className="flex flex-col gap-gutter-xs w-full"
                    >
                      <span className="font-label text-label-md text-light-on-surface">
                        지식 본문 직접 붙여넣기
                      </span>
                      <textarea
                        id="doc-text-input"
                        name="content"
                        required
                        rows={4}
                        value={sourceText}
                        onChange={(e) => setSourceText(e.target.value)}
                        placeholder="사내 공지사항이나 규정 원문을 여기에 붙여넣으세요..."
                        className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface font-body text-body-md border border-light-outline-variant placeholder:text-light-on-surface-variant/60 focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                      />
                    </label>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
                  <label
                    htmlFor="doc-title-input"
                    className="sm:col-span-2 flex flex-col gap-gutter-xs"
                  >
                    <span className="font-label text-label-md text-light-on-surface">
                      문서명
                    </span>
                    <input
                      id="doc-title-input"
                      name="title"
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="예: 2026년 정보보안 운영 지침"
                      className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface font-body text-body-md border border-light-outline-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                    />
                  </label>

                  <label
                    htmlFor="doc-category-select"
                    className="flex flex-col gap-gutter-xs"
                  >
                    <span className="font-label text-label-md text-light-on-surface">
                      카테고리
                    </span>
                    <select
                      id="doc-category-select"
                      name="category"
                      required
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface font-body text-body-md border border-light-outline-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                    >
                      <option value="" disabled>
                        카테고리 선택
                      </option>
                      <option value="인사">인사 · 복리후생</option>
                      <option value="보안">정보보안 · IT</option>
                      <option value="재무">재무 · 경비 정산</option>
                      <option value="총무">총무 · 시설</option>
                    </select>
                  </label>

                  <label
                    htmlFor="doc-version-input"
                    className="flex flex-col gap-gutter-xs"
                  >
                    <span className="font-label text-label-md text-light-on-surface">
                      문서 버전
                    </span>
                    <input
                      id="doc-version-input"
                      name="version"
                      type="text"
                      value={versionInput}
                      onChange={(e) => setVersionInput(e.target.value)}
                      placeholder="예: 1.0"
                      className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-md tabular-nums border border-light-outline-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                    />
                  </label>

                  {registerMessage ? (
                    <p
                      className={`sm:col-span-2 rounded px-gutter-md py-gutter-sm text-body-sm ${
                        registerMessage.type === "success"
                          ? "bg-success-container text-on-success-container"
                          : "bg-light-error-container text-light-on-error-container"
                      }`}
                    >
                      {registerMessage.text}
                    </p>
                  ) : null}

                  <div className="sm:col-span-2 flex justify-end pt-gutter-xs">
                    <button
                      type="submit"
                      disabled={isRegistering}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-xl py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg border border-light-primary hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-50"
                    >
                      <MaterialIcon name="publish" className="text-[18px]" />
                      <span>
                        {isRegistering
                          ? "임베딩 처리 중..."
                          : "문서 등록 및 임베딩 시작"}
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Right: Instant RAG Verification / Test Query Panel */}
            <div className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    즉시 검증 (테스트 질의)
                  </h2>
                  <span className="px-gutter-sm py-0.5 rounded-sm bg-light-primary-tint text-light-on-primary-tint font-mono text-mono-sm">
                    RAG Index Test
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  문서를 등록한 직후 벡터 검색이 정상적으로 매칭되는지 테스트
                  질의로 바로 확인하세요.
                </p>
              </div>

              <form
                onSubmit={handleVerifySubmit}
                className="flex flex-col sm:flex-row lg:flex-col gap-gutter-sm"
              >
                <label htmlFor="test-query-input" className="sr-only">
                  테스트 질의 입력
                </label>
                <input
                  id="test-query-input"
                  name="testQuery"
                  type="text"
                  value={testQuery}
                  onChange={(e) => setTestQuery(e.target.value)}
                  placeholder="검증할 질문을 입력하세요..."
                  className="flex-1 min-h-[44px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface font-body text-body-md border border-light-outline-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isVerifying}
                  className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-lg py-gutter-sm rounded bg-light-secondary text-light-on-secondary font-label text-label-lg border border-light-secondary hover:opacity-90 transition-opacity duration-state-change shrink-0 disabled:opacity-50"
                >
                  <MaterialIcon name="science" className="text-[18px]" />
                  <span>{isVerifying ? "검색 중..." : "테스트 질의 실행"}</span>
                </button>
              </form>

              <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  검색 청크 미리보기
                </span>

                {verifyError ? (
                  <p className="rounded px-gutter-md py-gutter-sm bg-light-error-container text-light-on-error-container text-body-sm">
                    {verifyError}
                  </p>
                ) : verifyMatches === null ? (
                  <div className="p-gutter-lg rounded bg-light-surface-container-low border border-dashed border-light-outline-variant text-center">
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      테스트 질의를 실행하면 매칭된 문서 청크가 표시됩니다.
                    </p>
                  </div>
                ) : verifyMatches.length === 0 ? (
                  <div className="p-gutter-lg rounded bg-light-surface-container-low border border-dashed border-light-outline-variant text-center">
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      매칭된 문서 청크가 없습니다. (유사도 기준 미달 또는 문서 미등록)
                    </p>
                  </div>
                ) : (
                  <ul className="flex flex-col gap-gutter-sm max-h-72 overflow-y-auto">
                    {verifyMatches.map((match) => (
                      <li
                        key={match.id}
                        className="p-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-label text-label-md text-light-on-surface truncate">
                            {match.title}
                          </span>
                          <span className="font-mono text-mono-sm text-light-primary shrink-0 tabular-nums">
                            {Math.round(match.similarity * 100)}%
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-3">
                          {match.content}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>

          {/* Section 2: Registered Document List & Management */}
          <section
            aria-label="등록된 문서 목록 및 관리"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                등록된 사내 문서 목록
              </h2>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm">
                <div className="relative flex items-center min-w-[240px]">
                  <span
                    aria-hidden="true"
                    className="absolute left-gutter-md text-light-on-surface-variant pointer-events-none flex items-center"
                  >
                    <MaterialIcon name="search" className="text-[18px]" />
                  </span>
                  <input
                    id="doc-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="문서명 또는 부서 검색..."
                    className="w-full min-h-10 pl-10 pr-gutter-md py-gutter-xs rounded bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm border border-light-outline-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </div>

                <select
                  id="doc-category-filter"
                  name="categoryFilter"
                  aria-label="카테고리 필터"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="min-h-10 px-gutter-md py-gutter-xs rounded bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm border border-light-outline-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                >
                  <option value="all">카테고리: 전체</option>
                  <option value="인사">인사 · 복지</option>
                  <option value="보안">정보보안</option>
                  <option value="재무">재무 · 경비</option>
                  <option value="총무">총무 · 시설</option>
                </select>

                <select
                  id="doc-status-filter"
                  name="statusFilter"
                  aria-label="처리 상태 필터"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="min-h-10 px-gutter-md py-gutter-xs rounded bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm border border-light-outline-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                >
                  <option value="all">상태: 전체</option>
                  <option value="done">반영 완료</option>
                  <option value="processing">분할·임베딩 처리 중</option>
                  <option value="failed">실패</option>
                </select>
              </div>
            </div>

            {docsError ? (
              <p className="rounded px-gutter-md py-gutter-sm bg-light-error-container text-light-on-error-container text-body-sm">
                {docsError}
              </p>
            ) : null}

            {isLoadingDocs ? (
              <div className="p-gutter-xl rounded-md bg-light-surface-container-low/60 border border-dashed border-light-outline-variant text-center">
                <p className="font-body text-body-md text-light-on-surface-variant">
                  문서 목록을 불러오는 중입니다...
                </p>
              </div>
            ) : filteredDocuments.length === 0 ? (
              <div className="p-gutter-xl rounded-md bg-light-surface-container-low/60 border border-dashed border-light-outline-variant flex flex-col items-center justify-center text-center gap-gutter-sm">
                <MaterialIcon
                  name="folder_open"
                  className="text-[32px] text-light-on-surface-variant"
                />
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {documents.length === 0
                    ? "등록된 사내 문서가 없습니다."
                    : "조건에 맞는 문서가 없습니다."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant text-mono-sm font-mono text-light-on-surface-variant">
                      <th className="py-gutter-sm pr-gutter-md">문서명</th>
                      <th className="py-gutter-sm px-gutter-md">카테고리</th>
                      <th className="py-gutter-sm px-gutter-md">버전</th>
                      <th className="py-gutter-sm px-gutter-md">상태</th>
                      <th className="py-gutter-sm px-gutter-md">기준일</th>
                      <th className="py-gutter-sm pl-gutter-md text-right">관리</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDocuments.map((doc) => {
                      const status = STATUS_META[doc.status] ?? STATUS_META.pending;
                      return (
                        <tr
                          key={doc.id}
                          className="border-b border-light-outline-variant/60 text-body-sm"
                        >
                          <td className="py-gutter-sm pr-gutter-md font-label text-light-on-surface">
                            <button
                              type="button"
                              onClick={() => void handleOpenDocument(doc.id)}
                              className="text-left hover:text-light-primary hover:underline underline-offset-4 transition-colors"
                            >
                              {doc.title}
                            </button>
                          </td>
                          <td className="py-gutter-sm px-gutter-md text-light-on-surface-variant">
                            {doc.category}
                          </td>
                          <td className="py-gutter-sm px-gutter-md font-mono text-mono-sm text-light-on-surface-variant">
                            v{doc.version}
                          </td>
                          <td className="py-gutter-sm px-gutter-md">
                            <span
                              className={`inline-flex items-center px-gutter-xs py-0.5 rounded-sm font-mono text-mono-sm ${status.className}`}
                            >
                              {status.label}
                            </span>
                          </td>
                          <td className="py-gutter-sm px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                            {doc.referenceDate}
                          </td>
                          <td className="py-gutter-sm pl-gutter-md text-right">
                            <button
                              type="button"
                              disabled={deletingId === doc.id}
                              onClick={() => void handleDeleteDocument(doc.id, doc.title)}
                              className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded border border-light-outline-variant text-light-on-surface-variant hover:text-light-error hover:border-light-error transition-colors disabled:opacity-50"
                            >
                              <MaterialIcon name="delete" className="text-[16px]" />
                              <span>{deletingId === doc.id ? "삭제 중" : "삭제"}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>

      {selectedDoc || isLoadingDetail || detailError ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="문서 전체 내용"
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/40 p-gutter-lg"
          onClick={() => {
            setSelectedDoc(null);
            setDetailError(null);
          }}
        >
          <div
            className="w-full max-w-3xl max-h-[85vh] rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-lg flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-gutter-md p-gutter-lg border-b border-light-outline-variant">
              <div className="min-w-0">
                <h3 className="font-headline text-headline-md text-light-on-surface truncate">
                  {selectedDoc ? selectedDoc.title : "문서 전체 보기"}
                </h3>
                {selectedDoc ? (
                  <p className="mt-1 font-mono text-mono-sm text-light-on-surface-variant">
                    {selectedDoc.category} · v{selectedDoc.version} ·{" "}
                    {selectedDoc.referenceDate} · 청크 {selectedDoc.chunks.length}개
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => {
                  setSelectedDoc(null);
                  setDetailError(null);
                }}
                className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low shrink-0"
              >
                <MaterialIcon name="close" className="text-[20px]" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-gutter-lg">
              {isLoadingDetail ? (
                <p className="font-body text-body-md text-light-on-surface-variant">
                  문서 내용을 불러오는 중입니다...
                </p>
              ) : detailError ? (
                <p className="rounded px-gutter-md py-gutter-sm bg-light-error-container text-light-on-error-container text-body-sm">
                  {detailError}
                </p>
              ) : selectedDoc && selectedDoc.chunks.length === 0 ? (
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {selectedDoc.errorMessage
                    ? `등록 실패 사유: ${selectedDoc.errorMessage}`
                    : "저장된 문서 본문(청크)이 없습니다."}
                </p>
              ) : selectedDoc ? (
                <div className="flex flex-col gap-gutter-md">
                  {selectedDoc.chunks.map((chunk) => (
                    <div
                      key={chunk.id}
                      className="bg-light-surface-container-low/60 border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-xs"
                    >
                      {chunk.section || chunk.page ? (
                        <div className="flex flex-wrap items-center gap-gutter-xs font-mono text-mono-sm text-light-on-surface-variant">
                          {chunk.section ? (
                            <span className="px-gutter-xs py-0.5 rounded-sm bg-light-primary-tint text-light-on-primary-tint">
                              {chunk.section}
                            </span>
                          ) : null}
                          {chunk.page ? (
                            <span className="px-gutter-xs py-0.5 rounded-sm bg-light-surface-container text-light-on-surface-variant">
                              p.{chunk.page}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                      <pre className="whitespace-pre-wrap break-words font-body text-body-md text-light-on-surface">
                        {chunk.content}
                      </pre>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
