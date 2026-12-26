"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MaterialIcon } from "@/shared/ui";

interface AppSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  navContent?: React.ReactNode;
  topAction?: React.ReactNode;
  userSlot?: React.ReactNode;
}

export function AppSidebar({
  isOpen,
  onClose,
  navContent,
  topAction,
  userSlot,
}: AppSidebarProps) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-light-on-surface/30 lg:hidden transition-opacity duration-drawer-enter"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="주 메뉴"
        className={`fixed inset-y-0 left-0 z-50 w-[280px] min-h-screen bg-light-surface-container-low border-r border-light-outline-variant flex flex-col justify-between transform lg:translate-x-0 lg:static lg:shrink-0 transition-transform duration-drawer-enter ease-drawer-enter ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col gap-gutter-lg p-gutter-lg border-b border-light-outline-variant">
          <div className="flex items-center justify-between gap-gutter-sm">
            <Link href="/" className="flex items-center gap-gutter-sm">
              <div className="w-8 h-8 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <MaterialIcon name="policy" className="text-[18px]" />
              </div>
              <div className="flex flex-col">
                <span className="font-headline text-title-md text-light-on-surface leading-tight">
                  Grounding Desk
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  사내 지식 AI
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="메뉴 닫기"
              className="lg:hidden inline-flex items-center justify-center w-[40px] h-[40px] rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-state-change"
            >
              <MaterialIcon name="close" className="text-[20px]" />
            </button>
          </div>

          {topAction}
        </div>

        <nav
          aria-label="과거 대화 이력"
          className="flex-1 overflow-y-auto p-gutter-md flex flex-col gap-gutter-lg"
        >
          {navContent ?? (
            <div className="px-gutter-sm py-gutter-lg text-center">
              <p className="font-body text-body-sm text-light-on-surface-variant">
                저장된 대화 이력이 없습니다.
              </p>
            </div>
          )}
        </nav>

        <div className="p-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-md bg-light-surface-container-low">
          <Link
            href="/admin"
            aria-current={isAdmin ? "page" : undefined}
            className={`w-full min-h-[44px] px-gutter-md py-gutter-sm rounded border flex items-center justify-between gap-gutter-sm transition-colors duration-state-change ${
              isAdmin
                ? "bg-light-primary text-light-on-primary border-light-primary"
                : "bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:border-light-primary hover:bg-light-primary-tint hover:text-light-on-primary-tint"
            }`}
          >
            <span className="flex items-center gap-gutter-sm">
              <MaterialIcon
                name="folder_managed"
                className={`text-[18px] ${
                  isAdmin ? "text-light-on-primary" : "text-light-primary"
                }`}
              />
              <span className="font-label text-label-lg">지식 관리(어드민)</span>
            </span>
            <span
              className={`px-gutter-xs py-0.5 rounded-sm font-mono text-mono-sm ${
                isAdmin
                  ? "bg-light-primary-container text-light-on-primary-container"
                  : "bg-light-secondary-container text-light-on-secondary-container"
              }`}
            >
              ADMIN
            </span>
          </Link>

          {userSlot ?? (
            <div className="flex items-center gap-gutter-md px-gutter-xs py-gutter-xs">
              <div className="w-9 h-9 rounded-full bg-light-surface-container text-light-on-surface-variant flex items-center justify-center shrink-0">
                <MaterialIcon name="person" className="text-[18px]" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-lg text-light-on-surface truncate">
                  로그인 사용자
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                  부서 · 권한 정보 없음
                </span>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
