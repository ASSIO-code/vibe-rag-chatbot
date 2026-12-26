import 'server-only';

import { createSupabaseAdminClient } from '@/shared/supabase/server';

import type { TextEmbedder } from './embedder.server';

export interface AdminDocumentSummary {
  id: string;
  sourceType: string;
  status: string;
  title: string;
  category: string;
  department: string;
  version: string;
  referenceDate: string;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SearchMatchChunk {
  id: string;
  documentId: string;
  title: string;
  content: string;
  section: string | null;
  page: number | null;
  similarity: number;
}

export async function listAdminDocuments(
  query?: string,
): Promise<AdminDocumentSummary[]> {
  const supabase = createSupabaseAdminClient();
  let builder = supabase
    .from('documents')
    .select(
      'id, source_type, status, title, category, department, version, reference_date, error_message, created_at, updated_at',
    )
    .order('created_at', { ascending: false });

  const trimmed = query?.trim();
  if (trimmed) {
    builder = builder.or(`title.ilike.%${trimmed}%,category.ilike.%${trimmed}%`);
  }

  const { data, error } = await builder;
  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row) => ({
    id: row.id as string,
    sourceType: row.source_type as string,
    status: row.status as string,
    title: row.title as string,
    category: row.category as string,
    department: row.department as string,
    version: row.version as string,
    referenceDate: row.reference_date as string,
    errorMessage: (row.error_message as string | null) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  }));
}

export async function deleteAdminDocument(documentId: string): Promise<void> {
  const supabase = createSupabaseAdminClient();
  const { error } = await supabase
    .from('documents')
    .delete()
    .eq('id', documentId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function verifyDocumentSearch(
  question: string,
  embedder: TextEmbedder,
  options?: { matchThreshold?: number; matchCount?: number },
): Promise<SearchMatchChunk[]> {
  const trimmed = question.trim();
  if (!trimmed) {
    return [];
  }

  const [queryEmbedding] = await embedder.embedTexts([trimmed]);
  if (!queryEmbedding || queryEmbedding.length === 0) {
    return [];
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.rpc('match_document_chunks', {
    query_embedding: queryEmbedding,
    match_threshold: options?.matchThreshold ?? 0.5,
    match_count: options?.matchCount ?? 5,
  });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: row.id as string,
    documentId: row.document_id as string,
    title: row.title as string,
    content: row.content as string,
    section: (row.section as string | null) ?? null,
    page: (row.page as number | null) ?? null,
    similarity: Number(row.similarity ?? 0),
  }));
}
