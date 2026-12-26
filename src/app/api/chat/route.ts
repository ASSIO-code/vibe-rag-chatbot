import { NextResponse } from 'next/server';

import {
  buildConversationTitle,
  conversationExists,
  createConversation,
  createRagAnswerStream,
  getRecentHistory,
  isValidUuid,
} from '@/features/chat/server';
import { createSupabaseServerClient } from '@/shared/supabase/server';

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: '로그인이 필요합니다.' },
        { status: 401 },
      );
    }

    const body = await request.json();
    const question =
      typeof body.question === 'string' ? body.question.trim() : '';
    const requestedConversationId =
      typeof body.conversationId === 'string' && body.conversationId.trim()
        ? body.conversationId.trim()
        : undefined;

    if (!question) {
      return NextResponse.json(
        { error: '질문을 입력해 주세요.' },
        { status: 400 },
      );
    }

    let conversationId: string;
    let conversationTitle: string | undefined;
    let history: Awaited<ReturnType<typeof getRecentHistory>> = [];

    if (requestedConversationId) {
      if (!isValidUuid(requestedConversationId)) {
        return NextResponse.json(
          { error: '올바르지 않은 대화 ID입니다.' },
          { status: 400 },
        );
      }

      const exists = await conversationExists(requestedConversationId);
      if (!exists) {
        return NextResponse.json(
          { error: '해당 대화를 찾을 수 없습니다.' },
          { status: 404 },
        );
      }

      conversationId = requestedConversationId;
      history = await getRecentHistory(requestedConversationId, 10);
    } else {
      const created = await createConversation(
        user.id,
        buildConversationTitle(question),
      );
      conversationId = created.id;
      conversationTitle = created.title;
    }

    const stream = createRagAnswerStream(question, {
      conversationId,
      conversationTitle,
      history,
    });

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
