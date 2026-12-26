import 'server-only';

import type {
  ChatMessage,
  ChatRole,
  ConversationSummary,
  HistoryMessage,
  SourceCitation,
} from '@/entities/chat';
import { createSupabaseServerClient } from '@/shared/supabase/server';

const TITLE_MAX_LENGTH = 40;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export async function conversationExists(conversationId: string): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('conversations')
    .select('id')
    .eq('id', conversationId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return Boolean(data);
}

export async function updateMessageFollowUps(
  messageId: string,
  suggestions: string[],
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase
    .from('messages')
    .update({ follow_up_suggestions: suggestions })
    .eq('id', messageId);
}

export function buildConversationTitle(question: string): string {
  const normalized = question.replace(/\s+/g, ' ').trim();
  if (!normalized) return '새 대화';
  return normalized.length > TITLE_MAX_LENGTH
    ? `${normalized.slice(0, TITLE_MAX_LENGTH)}…`
    : normalized;
}

export async function listConversations(limit = 30): Promise<ConversationSummary[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('conversations')
    .select('id, title, created_at, updated_at')
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row) => ({
    id: row.id as string,
    title: row.title as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  }));
}

export async function createConversation(
  userId: string,
  title: string,
): Promise<ConversationSummary> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('conversations')
    .insert({ user_id: userId, title })
    .select('id, title, created_at, updated_at')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? '대화를 생성하지 못했습니다.');
  }

  return {
    id: data.id as string,
    title: data.title as string,
    createdAt: data.created_at as string,
    updatedAt: data.updated_at as string,
  };
}

export async function getConversationMessages(
  conversationId: string,
): Promise<ChatMessage[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('messages')
    .select('id, conversation_id, role, content, sources, follow_up_suggestions, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row) => ({
    id: row.id as string,
    conversationId: row.conversation_id as string,
    role: row.role as ChatRole,
    content: row.content as string,
    sources: (row.sources as SourceCitation[] | null) ?? [],
    followUpSuggestions: (row.follow_up_suggestions as string[] | null) ?? [],
    createdAt: row.created_at as string,
  }));
}

export async function getRecentHistory(
  conversationId: string,
  limit = 10,
): Promise<HistoryMessage[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('messages')
    .select('role, content')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? [])
    .reverse()
    .map((row) => ({
      role: row.role as ChatRole,
      content: row.content as string,
    }));
}

export async function saveMessage(params: {
  conversationId: string;
  role: ChatRole;
  content: string;
  sources?: SourceCitation[];
  followUpSuggestions?: string[];
}): Promise<{ id: string }> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: params.conversationId,
      role: params.role,
      content: params.content,
      sources: params.sources ?? [],
      follow_up_suggestions: params.followUpSuggestions ?? [],
    })
    .select('id')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? '메시지를 저장하지 못했습니다.');
  }

  await supabase
    .from('conversations')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', params.conversationId);

  return { id: data.id as string };
}

export async function deleteConversation(conversationId: string): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('conversations')
    .delete()
    .eq('id', conversationId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function getReadyDocumentCount(): Promise<number> {
  const supabase = await createSupabaseServerClient();
  const { count, error } = await supabase
    .from('documents')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'ready');

  if (error) {
    return 0;
  }

  return count ?? 0;
}
