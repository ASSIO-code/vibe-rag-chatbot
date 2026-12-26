import { NextResponse } from 'next/server';

import type { FeedbackRating } from '@/entities/chat';
import { getCurrentUserSession } from '@/features/auth/server';
import { submitAnswerFeedback } from '@/features/chat/server';

export async function POST(request: Request) {
  const session = await getCurrentUserSession();
  if (!session) {
    return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const messageId =
      typeof body.messageId === 'string' ? body.messageId.trim() : '';
    const rating: FeedbackRating | null =
      body.rating === 'up' || body.rating === 'down' ? body.rating : null;
    const reason =
      typeof body.reason === 'string' ? body.reason.trim() || null : null;

    if (!messageId || !rating) {
      return NextResponse.json(
        { error: 'messageId와 rating(up/down)이 필요합니다.' },
        { status: 400 },
      );
    }

    const result = await submitAnswerFeedback({
      messageId,
      userId: session.userId,
      rating,
      reason,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '피드백 저장 중 오류가 발생했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
