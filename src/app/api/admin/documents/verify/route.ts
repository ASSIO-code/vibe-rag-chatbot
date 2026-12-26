import { NextResponse } from 'next/server';

import { canAccessAdminRoute } from '@/entities/auth';
import {
  createGeminiEmbedder,
  verifyDocumentSearch,
} from '@/features/admin-documents/server';
import { getCurrentUserSession } from '@/features/auth/server';

export async function POST(request: Request) {
  const session = await getCurrentUserSession();
  if (!session) {
    return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  }
  if (!canAccessAdminRoute(session.role)) {
    return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const question = typeof body.question === 'string' ? body.question.trim() : '';

    if (!question) {
      return NextResponse.json(
        { error: '테스트 질문을 입력해 주세요.' },
        { status: 400 },
      );
    }

    const matches = await verifyDocumentSearch(question, createGeminiEmbedder(), {
      matchThreshold:
        typeof body.matchThreshold === 'number' ? body.matchThreshold : 0.5,
      matchCount: typeof body.matchCount === 'number' ? body.matchCount : 5,
    });

    return NextResponse.json({ question, matches });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '즉시 검증 검색 중 오류가 발생했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
