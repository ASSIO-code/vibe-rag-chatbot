import 'server-only';

import type { FeedbackRating } from '@/entities/chat';
import { createSupabaseServerClient } from '@/shared/supabase/server';

export async function submitAnswerFeedback(params: {
  messageId: string;
  userId: string;
  rating: FeedbackRating;
  reason?: string | null;
}): Promise<{ id: string }> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('feedback')
    .insert({
      message_id: params.messageId,
      user_id: params.userId,
      rating: params.rating,
      reason: params.reason ?? null,
    })
    .select('id')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? '피드백 저장에 실패했습니다.');
  }

  return { id: data.id as string };
}
