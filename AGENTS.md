<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## 아키텍처 & 테스트 지침

- **슬림 FSD + VSA**: `src/app/`은 Next.js 라우팅·API(인증·요청 검증 후 슬라이스 호출) 전용. 비즈니스 코드는 `widgets → features → entities → shared` 단방향 import만 허용하며, `features/<slice>/`는 유스케이스 단위 수직 슬라이스로 구성해 UI·서버 로직·테스트를 함께 둔다. 공유 도메인 규칙과 인프라는 `entities/`, `shared/`로 분리한다.
- **경계/보안**: 슬라이스 외부에서는 클라이언트/공용 API는 `index.ts`, 서버 전용 유스케이스는 `server.ts`(또는 `*.server.ts`)로만 참조한다. LangChain·Gemini·Supabase 서버 클라이언트는 `server-only` 또는 `*.server.ts`로 분리해 클라이언트 번들에 섞이지 않게 하고, 일반 임직원/관리자 권한은 서버에서 검증한다.
- **실용적 TDD**: 회귀 위험이 큰 결정적 로직(청킹, 메타데이터/권한 검증, 응답·출처·추천 질문 파싱, 문서 상태 전이)에 TDD를 우선 적용한다.
- **Mock 분리**: Gemini LLM·임베딩 등 비결정적 외부 호출은 인터페이스로 추상화해 Mock으로 테스트한다. 답변 품질은 단위 테스트 대신 별도 평가(Eval)로 검증한다.
- **테스트 실행**: 테스트 러너(`vitest` 등) 도입 후 `package.json`의 `test` 스크립트로 검증하며, 테스트 파일은 대상 모듈 근처(`*.test.ts`)에 둔다.

