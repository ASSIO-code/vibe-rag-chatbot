# Grounding Desk (vibe-rag-chatbot)

사내 규정과 업무 매뉴얼을 기반으로 출처와 함께 답변하는 **RAG**(Retrieval-Augmented Generation) 기반 사내 지식 AI 어시스턴트입니다.

Next.js(App Router), LangChain, Gemini API, Supabase(Auth + PostgreSQL + `pgvector`)를 연동해 문서 등록·인덱싱부터 멀티턴 RAG 스트리밍 채팅, 연관 추가 질문 제안, 답변 피드백 수집까지 MVP 핵심 기능이 구현되어 있습니다.

---

## 주요 기능

### 1. 임직원용 RAG 채팅 (`/`)
- **멀티턴 스트리밍 질의응답**: 최근 대화 맥락을 바탕으로 검색 질의를 재작성한 뒤 `pgvector` 유사도 검색을 수행하고, Gemini 응답을 NDJSON 스트리밍으로 실시간 출력합니다.
- **출처 및 근거 표시**: 답변에 활용된 원본 문서명, 섹션, 페이지, 본문 스니펫을 함께 제시합니다.
- **근거 부족 시 안전 안내**: 등록된 사내 문서에서 일치하는 근거를 찾지 못한 경우 사내 규정·수치를 추측하지 않고 담당 부서 문의를 안내합니다.
- **비동기 연관 추가 질문 제안**: 본문 답변 완료 후 검색된 문서 조각 안에 실제 답이 존재하는 추천 질문 2~3개를 클릭 가능한 칩으로 제공합니다.
- **대화 이력 관리 및 피드백**: 사용자별 대화 목록 조회·이어하기·삭제와 답변별 좋아요(`up`)/아쉬워요(`down`) 피드백 저장을 지원합니다.

### 2. 지식 관리자용 문서 관리 (`/admin`)
- **문서 등록**: 파일 드래그 앤 드롭(`.pdf`, `.docx`, `.txt`, `.md`, 최대 50MB), 외부 공개 URL 연동(SSRF 방어 적용), 텍스트 직접 입력을 지원합니다.
- **메타데이터 및 처리 상태 관리**: 문서명, 카테고리, 적용 부서, 버전, 기준일을 입력하며 `pending` → `processing` → `ready` 또는 `failed` 상태 전이를 추적합니다.
- **자동 RAG 인덱싱**: 문서 본문을 추출해 섹션·페이지 정보를 보존한 채 청킹(기본 800자, 겹침 120자)하고, `gemini-embedding-2`(768차원)로 임베딩해 `pgvector`에 저장합니다.
- **문서 목록 관리 및 상세 뷰어**: 검색, 카테고리·상태 필터링, 청크 단위 상세 보기 모달, 문서 삭제(연관 청크 자동 정리)를 제공합니다.
- **즉시 검증 패널**: 등록 직후 테스트 질문을 입력해 벡터 유사도 검색 결과와 유사도 점수를 바로 확인할 수 있습니다.

### 3. 인증 및 역할 기반 접근 제어 (`/login`)
- Supabase Auth 기반 이메일·비밀번호 로그인 및 회원가입을 제공합니다.
- 신규 가입 시 DB 트리거(`handle_new_user`)로 `public.profiles`에 기본 역할(`employee`)이 자동 생성되며, `/admin` 페이지와 관리자 API는 서버에서 `admin` 역할을 검증합니다.

---

## 기술 스택

| 영역 | 기술 |
| :--- | :--- |
| **프레임워크** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 |
| **AI / RAG** | LangChain (`@langchain/core`, `@langchain/google-genai`, `@langchain/textsplitters`), Gemini API (`gemini-embedding-2`, `gemini-3.5-flash-lite`) |
| **데이터베이스 / 인증** | Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL + `pgvector` (768차원), Row Level Security(RLS) |
| **문서 파싱** | `pdf-parse` (PDF 페이지 추출), `mammoth` (DOCX 텍스트 추출) |
| **테스트** | Vitest (`vitest run`) |

---

## 시작하기

### 1. 패키지 설치

```bash
npm install
```

### 2. 환경변수 설정

프로젝트 루트에 `.env.local` 파일을 생성하고 아래 값을 설정합니다.

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-or-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
GEMINI_API_KEY=your-gemini-api-key
```

> `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` 대신 기존 `NEXT_PUBLIC_SUPABASE_ANON_KEY`도 폴백으로 지원합니다.

### 3. Supabase 데이터베이스 마이그레이션

Supabase 프로젝트에 아래 SQL 마이그레이션 파일을 순서대로 적용합니다.

1. `supabase/migrations/0001_initial_schema.sql`: `vector` 확장, 테이블(`profiles`, `documents`, `document_chunks`, `conversations`, `messages`, `feedback`), RLS 정책, `is_admin()` 및 `match_document_chunks()` RPC 생성
2. `supabase/migrations/0002_auto_create_profile.sql`: 신규 가입 사용자 `profiles` 자동 생성 트리거

관리자 화면(`/admin`)을 사용하려면 회원가입 후 Supabase에서 해당 계정의 `public.profiles.role`을 `admin`으로 변경합니다.

```sql
update public.profiles
set role = 'admin'
where email = 'admin@company.com';
```

### 4. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 아래 경로로 접속합니다.

- 일반 임직원용 채팅 화면: http://localhost:3000
- 로그인 / 회원가입 화면: http://localhost:3000/login
- 지식 관리자용 문서 관리 화면: http://localhost:3000/admin

테스트용 샘플 문서로 `sample-docs/information-security-policy.md`를 업로드해 RAG 검색과 답변을 바로 확인해 볼 수 있습니다.

### 5. 테스트 및 빌드 명령어

```bash
# 단위 테스트 실행 (Vitest)
npm test

# 테스트 워치 모드
npm run test:watch

# 프로덕션 빌드 및 타입 검사
npm run build

# 빌드 결과 실행
npm run start

# 린트 검사
npm run lint
```

---

## API 엔드포인트

| 메서드 | 경로 | 권한 | 설명 |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/chat` | 로그인 사용자 | 멀티턴 RAG 검색 및 NDJSON 스트리밍 답변 생성 |
| `GET` | `/api/chat/conversations` | 로그인 사용자 | 본인 대화 이력 목록 조회 |
| `GET` | `/api/chat/conversations/[id]` | 로그인 사용자 | 특정 대화의 메시지 이력 조회 |
| `DELETE` | `/api/chat/conversations/[id]` | 로그인 사용자 | 특정 대화 삭제 |
| `POST` | `/api/chat/follow-ups` | 로그인 사용자 | 검색된 근거 기반 연관 추가 질문 2~3개 생성 |
| `POST` | `/api/chat/feedback` | 로그인 사용자 | 답변 피드백(`up` / `down`, 사유) 저장 |
| `GET` | `/api/admin/documents` | 관리자 | 등록 문서 목록 조회 (`?q=` 검색 지원) |
| `POST` | `/api/admin/documents` | 관리자 | 파일·URL·텍스트 문서 등록 및 청킹·임베딩 인덱싱 |
| `GET` | `/api/admin/documents/[id]` | 관리자 | 문서 상세 정보 및 청크 목록 조회 |
| `DELETE` | `/api/admin/documents/[id]` | 관리자 | 문서 및 연관 청크 삭제 |
| `POST` | `/api/admin/documents/verify` | 관리자 | 등록 문서 대상 벡터 유사도 즉시 검증 검색 |

---

## 폴더 구조 (슬림 FSD + VSA)

```text
src/
├── app/                              # Next.js App Router 페이지 및 API 라우트
│   ├── page.tsx                      # / (일반 임직원용 RAG 채팅)
│   ├── login/page.tsx                # /login (로그인·회원가입)
│   ├── admin/page.tsx                # /admin (지식 관리자용 문서 관리)
│   └── api/
│       ├── chat/                     # 채팅 스트리밍, 대화 이력, 추천 질문, 피드백 API
│       └── admin/documents/          # 문서 CRUD, 인덱싱, 즉시 검증 API
├── widgets/
│   └── app-shell/                    # 공통 반응형 사이드바 위젯
├── features/
│   ├── auth/                         # 서버 세션 조회 및 관리자 접근 제어
│   ├── chat/                         # 채팅 UI, 스트리밍·대화·추천 질문·피드백 로직 및 테스트
│   └── admin-documents/              # 문서 관리 UI, 파싱·청킹·임베딩·검증·저장소 로직 및 테스트
├── entities/
│   ├── auth/                         # 사용자 역할(employee/admin) 규칙
│   ├── chat/                         # 대화·메시지·출처·피드백 도메인 타입
│   └── document/                     # 문서 메타데이터 및 상태 전이 규칙
└── shared/
    ├── config/                       # 클라이언트/서버 환경변수 경계 분리
    ├── supabase/                     # 브라우저/서버 Supabase 클라이언트
    └── ui/                           # 공통 UI 컴포넌트 (MaterialIcon 등)
```

- `supabase/migrations/`: PostgreSQL + `pgvector` 스키마 및 트리거 SQL
- `sample-docs/`: RAG 테스트용 샘플 사내 규정 문서
- `stitch_rag/`: 원본 Stitch 디자인 HTML 참고 파일
- `PRD.md`, `DESIGN.md`, `PLAN.md`, `AGENTS.md`: 기획, 디자인 시스템, 구현 로드맵, 아키텍처 가이드 문서
