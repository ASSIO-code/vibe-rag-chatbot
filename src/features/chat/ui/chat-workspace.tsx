"use client";

import { useState } from "react";
import { MaterialIcon } from "@/shared/ui";
import { AppSidebar } from "@/widgets/app-shell";

export function ChatWorkspace() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface">
      <AppSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        topAction={
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg border border-light-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change ease-state-change"
          >
            <MaterialIcon name="add_comment" className="text-[18px]" />
            <span>새 대화 시작</span>
          </button>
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
            aria-label="새 대화 시작"
            className="inline-flex items-center justify-center w-[44px] h-[44px] rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change ease-state-change"
          >
            <MaterialIcon name="edit_square" className="text-[20px]" />
          </button>
        </header>

        {/* Desktop Subtle Context Bar */}
        <div className="hidden lg:flex items-center justify-between px-gutter-xl py-gutter-md bg-light-surface-container-lowest border-b border-light-outline-variant">
          <div className="flex items-center gap-gutter-md">
            <span className="font-title text-title-md text-light-on-surface">
              새 대화
            </span>
            <span className="inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-sm bg-light-surface-container-low text-light-on-surface-variant font-mono text-mono-sm border border-light-outline-variant">
              <span
                className="w-1.5 h-1.5 rounded-full bg-light-outline"
                aria-hidden="true"
              />
              <span>사내 문서 연동 대기</span>
            </span>
          </div>
        </div>

        {/* Main Scrollable Chat Container */}
        <main className="flex-1 w-full max-w-4xl mx-auto px-gutter-lg lg:px-gutter-xl py-gutter-xl pb-40 flex flex-col gap-gutter-xl">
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
        </main>

        {/* Fixed Bottom Natural Language Input Bar */}
        <div className="sticky bottom-0 z-20 bg-light-surface/95 border-t border-light-outline-variant px-gutter-lg lg:px-gutter-xl py-gutter-md">
          <form
            onSubmit={(e) => e.preventDefault()}
            className="max-w-4xl mx-auto flex flex-col gap-gutter-xs"
          >
            <div className="flex items-end gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary transition-colors duration-state-change">
              <label htmlFor="chat-query-input" className="sr-only">
                사내 문서 관련 질문 입력
              </label>
              <textarea
                id="chat-query-input"
                rows={1}
                placeholder="사내 규정, 매뉴얼, 프로젝트 문서에 대해 질문하세요..."
                className="flex-1 resize-none border-0 bg-transparent px-gutter-sm py-gutter-sm text-body-md font-body text-light-on-surface placeholder:text-light-on-surface-variant/60 focus:ring-0 focus:outline-none min-h-[44px]"
              />
              <button
                type="submit"
                aria-label="질문 전송"
                className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] min-w-[44px] px-gutter-md lg:px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg border border-light-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change shrink-0"
              >
                <span className="hidden sm:inline">전송</span>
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
