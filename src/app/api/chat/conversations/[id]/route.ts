import { NextResponse } from 'next/server';

import {
  deleteConversation,
  getConversationMessages,
  isValidUuid,
} from '@/features/chat/server';
import { createSupabaseServerClient } from '@/shared/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const { id } = await context.params;
    if (!isValidUuid(id)) {
      return NextResponse.json(
        { error: '올바르지 않은 대화 ID입니다.' },
        { status: 400 },
      );
    }

    const messages = await getConversationMessages(id);
    return NextResponse.json({ messages });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '대화 내용을 불러오지 못했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const { id } = await context.params;
    if (!isValidUuid(id)) {
      return NextResponse.json(
        { error: '올바르지 않은 대화 ID입니다.' },
        { status: 400 },
      );
    }

    await deleteConversation(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '대화를 삭제하지 못했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
