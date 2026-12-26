# Grounding Desk 구현 로드맵 (PLAN.md)

[PRD.md](./PRD.md) 1단계(MVP)와 [AGENTS.md](./AGENTS.md) 아키텍처(슬림 FSD + VSA, 실용적 TDD)를 기준으로 **기능 단위**(F1~F6) 구현 계획과 진행 상태를 관리하는 마스터 문서입니다.

- 각 기능의 **상세 구현 계획서**는 직전 단계 완료 후 실제 코드와 최신 문서(Context7 등)를 기준으로 작성합니다.
- 완료 시 상태와 검증 결과를 이 문서에 업데이트합니다.

---

## 의존성 구조

```mermaid
flowchart LR
  F1["F1. 기반 세팅·테스트"] --> F2["F2. Supabase·인증·권한"]
  F2 --> F3["F3. 문서 등록·인덱싱"]
  F3 --> F4["F4. 문서 관리·즉시 검증"]
  F3 --> F5["F5. RAG 스트리밍 채팅"]
  F5 --> F6["F6. 연관 질문·피드백"]
```

---

## 전체 진행 현황

| ID | 기능 단위 | 선행 단계 | 상태 | 주요 산출물 / 상세 계획 |
| :--- | :--- | :--- | :--- | :--- |
| **F1** | 기반 세팅 및 테스트 환경 | - | 완료 | `vitest`, `server-only`, `shared/config`, `entities/`, [implementation_plan_f1.md](file:///C:/Users/Admin/.gemini/antigravity/brain/2599511e-a299-4380-8797-ef80a4e0a8af/implementation_plan_f1.md) |
| **F2** | Supabase 연동 및 인증·권한 | F1 | 완료 | DB 스키마(`pgvector`·RLS), `@supabase/ssr` 클라이언트, 로그인 및 일반/관리자 역할 분리, [implementation_plan_f2.md](file:///C:/Users/Admin/.gemini/antigravity/brain/2599511e-a299-4380-8797-ef80a4e0a8af/implementation_plan_f2.md) |
| **F3** | 문서 등록 및 RAG 인덱싱 (`/admin`) | F2 | 완료 | 파일/URL/텍스트 등록, 메타데이터 검증, 청킹·Gemini 임베딩·벡터 저장, 상태 전이, [implementation_plan_f3.md](file:///C:/Users/Admin/.gemini/antigravity/brain/2599511e-a299-4380-8797-ef80a4e0a8af/implementation_plan_f3.md) |
| **F4** | 문서 목록 관리 및 즉시 검증 (`/admin`) | F3 | 완료 | 목록 조회·검색, 삭제(폐기), 등록 직후 간편 질의 테스트, [implementation_plan_f4.md](file:///C:/Users/Admin/.gemini/antigravity/brain/2599511e-a299-4380-8797-ef80a4e0a8af/implementation_plan_f4.md) |
| **F5** | RAG 스트리밍 채팅 및 출처 표시 (`/`) | F3 | 완료 | 유사도 검색, Gemini 스트리밍 답변, 출처/근거 표시, 미답변 안내, 대화 이력 저장, [implementation_plan_f5.md](file:///C:/Users/Admin/.gemini/antigravity/brain/2599511e-a299-4380-8797-ef80a4e0a8af/implementation_plan_f5.md) |
| **F6** | 연관 추가 질문 제안 및 피드백 (`/`) | F5 | 완료 | 답변 완료 후 비동기 추천 질문 칩 2~3개 생성, 좋아요/아쉬워요 피드백 수집, [implementation_plan_f6.md](file:///C:/Users/Admin/.gemini/antigravity/brain/2599511e-a299-4380-8797-ef80a4e0a8af/implementation_plan_f6.md) |

---

## 기능 단위별 범위 요약

### F1. 기반 세팅 및 테스트 환경
- `vitest` 도입 및 `npm test` 스크립트 구성 (`vitest.config.ts`, `@/` 별칭)
- `server-only` 패키지 및 환경변수 템플릿(`.env.example`)·경계 분리(`shared/config/env.ts`, `env.server.ts`)
- 공통 도메인 모델(`entities/document`, `entities/chat`) 및 문서 상태 전이 검증 TDD(`status.test.ts`)

### F2. Supabase 연동 및 인증·권한
- Supabase 테이블 스키마 설계 및 마이그레이션(`documents`, `document_chunks`, `conversations`, `messages`, `feedback`, `pgvector`)
- `@supabase/ssr` 기반 서버/브라우저 클라이언트 및 세션 처리
- 일반 임직원/지식 관리자 역할 분리 및 `/admin` 서버 측 접근 제어

### F3. 문서 등록 및 RAG 인덱싱 (`/admin`)
- 파일·URL·텍스트 문서 등록 API 및 메타데이터 입력 검증
- 청킹(`LangChain`), 임베딩(`Gemini API`), 벡터 저장 파이프라인
- 문서 상태 전이(`pending → processing → ready | failed`) 반영 및 mock 기반 단위 테스트

### F4. 문서 목록 관리 및 즉시 검증 (`/admin`)
- 등록 문서 목록 조회·검색 UI/API 연동
- 문서 삭제(폐기) 및 연관 청크 정리
- 등록 직후 해당 문서 검색 가능 여부를 확인하는 간편 질의 테스트 패널 연동

### F5. RAG 스트리밍 채팅 및 출처 표시 (`/`)
- 질문 임베딩 및 `pgvector` 의미 기반 유사도 검색
- `Gemini API` 실시간 스트리밍 답변 생성 및 출처(문서명·섹션/페이지) 표시
- 근거 부족 시 미답변 안내 및 대화 이력 저장·조회

### F6. 연관 추가 질문 제안 및 피드백 (`/`)
- 본문 스트리밍 완료 후 비동기 추천 질문 칩 2~3개 생성 (검색된 청크 내 근거 기반)
- 미답변 시 추천 질문 생략 또는 관련 키워드 대체
- 답변별 좋아요/아쉬워요 및 사유 피드백 수집 API/UI 연동
