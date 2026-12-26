import type { Metadata } from "next";
import { Albert_Sans, Noto_Sans_KR, Spline_Sans_Mono } from "next/font/google";
import "./globals.css";

const albertSans = Albert_Sans({
  variable: "--font-albert-sans",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const notoSansKr = Noto_Sans_KR({
  variable: "--font-noto-sans-kr",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const splineSansMono = Spline_Sans_Mono({
  variable: "--font-spline-sans-mono",
  subsets: ["latin"],
  weight: ["500", "600"],
});

export const metadata: Metadata = {
  title: "Grounding Desk — 사내 지식 AI 어시스턴트",
  description: "근거 기반 사내 규정 및 업무 매뉴얼 검색 AI 어시스턴트",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${albertSans.variable} ${notoSansKr.variable} ${splineSansMono.variable} h-full antialiased`}
    >
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full bg-light-surface text-light-on-surface font-body">
        {children}
      </body>
    </html>
  );
}
