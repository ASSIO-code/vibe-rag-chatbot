import { NextResponse } from 'next/server';

import { listConversations } from '@/features/chat/server';
import { createSupabaseServerClient } from '@/shared/supabase/server';

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ conversations: [] }, { status: 401 });
    }

    const conversations = await listConversations();
    return NextResponse.json({ conversations });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '대화 목록을 불러오지 못했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
