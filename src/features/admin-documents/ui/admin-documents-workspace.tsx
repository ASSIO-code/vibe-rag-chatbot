"use client";

import Link from "next/link";
import { useState } from "react";
import { MaterialIcon } from "@/shared/ui";
import { AppSidebar } from "@/widgets/app-shell";

type UploadTab = "file" | "url" | "text";

export interface AdminWorkspaceUser {
  email: string;
  role: "admin" | "employee";
  department: string | null;
}

interface AdminDocumentsWorkspaceProps {
  user?: AdminWorkspaceUser | null;
}

export function AdminDocumentsWorkspace({ user }: AdminDocumentsWorkspaceProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<UploadTab>("file");

  const roleLabel = user?.role === "admin" ? "관리자" : "임직원";
  const subLabel = user
    ? [user.department ?? "부서 미지정", roleLabel].join(" · ")
    : "부서 · 권한 정보 없음";

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface">
      <AppSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        topAction={
          <Link
            href="/"
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg border border-light-outline-variant hover:border-light-primary hover:bg-light-primary-tint hover:text-light-on-primary-tint transition-colors duration-state-change ease-state-change"
          >
            <MaterialIcon name="arrow_back" className="text-[18px]" />
            <span>채팅으로 돌아가기</span>
          </Link>
        }
        userSlot={
          user ? (
            <div className="flex items-center gap-gutter-md px-gutter-xs py-gutter-xs">
              <div className="w-9 h-9 rounded-full bg-light-primary-tint text-light-on-primary-tint flex items-center justify-center shrink-0 font-label text-label-lg uppercase">
                {user.email.slice(0, 1) || "U"}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-lg text-light-on-surface truncate">
                  {user.email}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                  {subLabel}
                </span>
              </div>
            </div>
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
                  전체 등록 문서 0건
                </span>
                <span className="inline-flex items-center gap-1.5 px-gutter-sm py-gutter-xs rounded-sm bg-success-container text-on-success-container font-mono text-mono-sm tabular-nums">
                  반영 완료 0건
                </span>
                <span className="inline-flex items-center gap-1.5 px-gutter-sm py-gutter-xs rounded-sm bg-info-container text-on-info-container font-mono text-mono-sm tabular-nums">
                  임베딩 처리 중 0건
                </span>
                <span className="inline-flex items-center gap-1.5 px-gutter-sm py-gutter-xs rounded-sm bg-light-error-container text-light-on-error-container font-mono text-mono-sm tabular-nums">
                  실패 0건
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
                        onClick={() => setActiveTab(tab.id)}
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

              {activeTab === "file" && (
                <div className="flex flex-col gap-gutter-sm">
                  <label
                    htmlFor="doc-file-input"
                    className="cursor-pointer rounded-md border-2 border-dashed border-light-outline-variant bg-light-surface-container-low/60 hover:border-light-primary hover:bg-light-primary-tint/30 p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-sm transition-colors duration-state-change"
                  >
                    <span className="w-11 h-11 rounded bg-light-primary-tint text-light-on-primary-tint flex items-center justify-center">
                      <MaterialIcon name="upload_file" className="text-[24px]" />
                    </span>
                    <div className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-lg text-light-on-surface">
                        <span className="hidden sm:inline">
                          여기에 파일을 드래그 앤 드롭하거나 클릭하여 선택하세요
                        </span>
                        <span className="sm:hidden">
                          탭하여 업로드할 문서를 선택하세요
                        </span>
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant">
                        지원 형식: PDF, Word(.docx), Markdown(.md), 텍스트(.txt) · 최대 50MB
                      </span>
                    </div>
                    <input
                      id="doc-file-input"
                      type="file"
                      accept=".pdf,.docx,.md,.txt"
                      className="sr-only"
                    />
                  </label>
                </div>
              )}

              {activeTab === "url" && (
                <div className="flex flex-col gap-gutter-xs">
                  <label className="flex flex-col gap-gutter-xs w-full">
                    <span className="font-label text-label-md text-light-on-surface">
                      사내 위키 / 노션 / Confluence URL
                    </span>
                    <input
                      type="url"
                      placeholder="https://wiki.corp.internal/..."
                      className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface font-body text-body-md border border-light-outline-variant placeholder:text-light-on-surface-variant/60 focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                    />
                  </label>
                </div>
              )}

              {activeTab === "text" && (
                <div className="flex flex-col gap-gutter-xs">
                  <label className="flex flex-col gap-gutter-xs w-full">
                    <span className="font-label text-label-md text-light-on-surface">
                      지식 본문 직접 붙여넣기
                    </span>
                    <textarea
                      rows={4}
                      placeholder="사내 공지사항이나 규정 원문을 여기에 붙여넣으세요..."
                      className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface font-body text-body-md border border-light-outline-variant placeholder:text-light-on-surface-variant/60 focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                    />
                  </label>
                </div>
              )}

              {/* Metadata Form */}
              <form
                onSubmit={(e) => e.preventDefault()}
                className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-gutter-sm border-t border-light-outline-variant"
              >
                <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface">
                    문서명
                  </span>
                  <input
                    type="text"
                    placeholder="예: 2026년 정보보안 운영 지침"
                    className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface font-body text-body-md border border-light-outline-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface">
                    카테고리
                  </span>
                  <select
                    defaultValue=""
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

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface">
                    문서 버전 / 기준일
                  </span>
                  <input
                    type="text"
                    placeholder="예: v1.0 · YYYY.MM.DD"
                    className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-md tabular-nums border border-light-outline-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>

                <div className="sm:col-span-2 flex justify-end pt-gutter-xs">
                  <button
                    type="submit"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-xl py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg border border-light-primary hover:bg-light-primary-container transition-colors duration-state-change"
                  >
                    <MaterialIcon name="publish" className="text-[18px]" />
                    <span>문서 등록 및 임베딩 시작</span>
                  </button>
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
                onSubmit={(e) => e.preventDefault()}
                className="flex flex-col sm:flex-row lg:flex-col gap-gutter-sm"
              >
                <label htmlFor="test-query-input" className="sr-only">
                  테스트 질의 입력
                </label>
                <input
                  id="test-query-input"
                  type="text"
                  placeholder="검증할 질문을 입력하세요..."
                  className="flex-1 min-h-[44px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface font-body text-body-md border border-light-outline-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-lg py-gutter-sm rounded bg-light-secondary text-light-on-secondary font-label text-label-lg border border-light-secondary hover:opacity-90 transition-opacity duration-state-change shrink-0"
                >
                  <MaterialIcon name="science" className="text-[18px]" />
                  <span>테스트 질의 실행</span>
                </button>
              </form>

              <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  검색 청크 미리보기
                </span>
                <div className="p-gutter-lg rounded bg-light-surface-container-low border border-dashed border-light-outline-variant text-center">
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    테스트 질의를 실행하면 매칭된 문서 청크가 표시됩니다.
                  </p>
                </div>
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
                    placeholder="문서명 또는 부서 검색..."
                    className="w-full min-h-10 pl-10 pr-gutter-md py-gutter-xs rounded bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm border border-light-outline-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </div>

                <select
                  aria-label="카테고리 필터"
                  defaultValue="all"
                  className="min-h-10 px-gutter-md py-gutter-xs rounded bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm border border-light-outline-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                >
                  <option value="all">카테고리: 전체</option>
                  <option value="인사">인사 · 복지</option>
                  <option value="보안">정보보안</option>
                  <option value="재무">재무 · 경비</option>
                </select>

                <select
                  aria-label="처리 상태 필터"
                  defaultValue="all"
                  className="min-h-10 px-gutter-md py-gutter-xs rounded bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm border border-light-outline-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                >
                  <option value="all">상태: 전체</option>
                  <option value="done">반영 완료</option>
                  <option value="processing">분할·임베딩 처리 중</option>
                  <option value="failed">실패</option>
                </select>
              </div>
            </div>

            <div className="p-gutter-xl rounded-md bg-light-surface-container-low/60 border border-dashed border-light-outline-variant flex flex-col items-center justify-center text-center gap-gutter-sm">
              <MaterialIcon
                name="folder_open"
                className="text-[32px] text-light-on-surface-variant"
              />
              <p className="font-body text-body-md text-light-on-surface-variant">
                등록된 사내 문서가 없습니다.
              </p>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
