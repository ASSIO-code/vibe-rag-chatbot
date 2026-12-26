import { NextResponse } from 'next/server';

import { createRagAnswerStream } from '@/features/chat/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const question =
      typeof body.question === 'string' ? body.question.trim() : '';

    if (!question) {
      return NextResponse.json(
        { error: '질문을 입력해 주세요.' },
        { status: 400 },
      );
    }

    const stream = createRagAnswerStream(question);
    return new Response(stream, {
      headers: {
        'Content-Type': 'application/x-ndjson; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '채팅 요청 처리 중 오류가 발생했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
