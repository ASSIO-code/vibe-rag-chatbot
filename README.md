# Grounding Desk (vibe-rag-chatbot)

사내 규정과 업무 매뉴얼을 기반으로 출처와 함께 답변하는 RAG (Retrieval-Augmented Generation) 기반 사내 지식 AI 어시스턴트 프로젝트입니다.

현재는 Stitch 디자인(`stitch_rag/`)을 Next.js + Tailwind CSS v4 화면으로 이식한 단계입니다. (Mock 데이터 및 백엔드/LLM 연동 전 상태)

---

## 시작하기

### 1. 패키지 설치

```bash
npm install
```

### 2. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 아래 주소로 접속합니다.

- 일반 임직원용 채팅 화면: http://localhost:3000
- 지식 관리자용 문서 관리 화면: http://localhost:3000/admin

### 3. 기타 명령어

```bash
# 프로덕션 빌드 및 타입 검사
npm run build

# 빌드 결과 실행
npm run start

# 린트 검사
npm run lint
```

---

## 화면 구성

| 경로 | 설명 |
| :--- | :--- |
| `/` | 일반 임직원용 채팅 화면 (PC 고정 사이드바 / 모바일 드로어, 초기 안내 화면, 질문 입력 바) |
| `/admin` | 지식 관리자용 어드민 화면 (문서 등록 폼: 파일 업로드·URL 연동·텍스트 입력 탭, 즉시 검증 패널, 문서 목록) |

---

## 폴더 구조 (슬림 FSD + VSA)

```text
src/
├── app/                     # Next.js 라우팅 및 전역 레이아웃/스타일
│   ├── globals.css          # Tailwind v4 디자인 토큰
│   ├── layout.tsx           # 폰트 및 아이콘 설정
│   ├── page.tsx             # / (일반 임직원용 채팅)
│   └── admin/page.tsx       # /admin (지식 관리자용 문서 관리)
├── widgets/
│   └── app-shell/           # 공통 반응형 사이드바 위젯
├── features/
│   ├── chat/                # 채팅 UI 슬라이스
│   └── admin-documents/     # 문서 관리 UI 슬라이스
└── shared/
    └── ui/                  # 공통 UI 컴포넌트 (MaterialIcon 등)
```

- `stitch_rag/`: 원본 Stitch 디자인 HTML 참고 파일 (유지)
- `PRD.md`, `DESIGN.md`, `AGENTS.md`: 기획, 디자인 시스템, 아키텍처 가이드 문서
