import { NextResponse } from 'next/server';

import { getCurrentUserSession } from '@/features/auth/server';
import {
  generateFollowUpSuggestions,
  isValidUuid,
  updateMessageFollowUps,
} from '@/features/chat/server';

export async function POST(request: Request) {
  const session = await getCurrentUserSession();
  if (!session) {
    return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const question =
      typeof body.question === 'string' ? body.question.trim() : '';
    const answer = typeof body.answer === 'string' ? body.answer.trim() : '';
    const messageId =
      typeof body.messageId === 'string' ? body.messageId.trim() : '';
    const snippets = Array.isArray(body.snippets)
      ? body.snippets.filter((item: unknown): item is string => typeof item === 'string')
      : [];

    if (!question || !answer || snippets.length === 0) {
      return NextResponse.json({ suggestions: [] });
    }

    const suggestions = await generateFollowUpSuggestions({
      question,
      answer,
      snippets,
    });

    if (messageId && isValidUuid(messageId) && suggestions.length > 0) {
      await updateMessageFollowUps(messageId, suggestions).catch(() => {});
    }

    return NextResponse.json({ suggestions });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '추천 질문 생성 중 오류가 발생했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
