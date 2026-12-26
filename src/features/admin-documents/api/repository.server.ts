import 'server-only';

import { createSupabaseAdminClient } from '@/shared/supabase/server';

import type { IngestRepository } from './ingest.server';

export function createSupabaseIngestRepository(): IngestRepository {
  const supabase = createSupabaseAdminClient();

  return {
    async createDocument({ sourceType, metadata, createdBy }) {
      const { data, error } = await supabase
        .from('documents')
        .insert({
          source_type: sourceType,
          status: 'pending',
          title: metadata.title,
          category: metadata.category,
          department: metadata.department,
          version: metadata.version,
          reference_date: metadata.referenceDate,
          created_by: createdBy,
        })
        .select('id')
        .single();

      if (error || !data) {
        throw new Error(error?.message ?? '문서 생성에 실패했습니다.');
      }

      return { id: data.id as string };
    },

    async updateDocumentStatus(documentId, status, errorMessage = null) {
      const { error } = await supabase
        .from('documents')
        .update({
          status,
          error_message: errorMessage,
          updated_at: new Date().toISOString(),
        })
        .eq('id', documentId);

      if (error) {
        throw new Error(error.message);
      }
    },

    async insertChunks(chunks) {
      const rows = chunks.map((chunk) => ({
        document_id: chunk.documentId,
        chunk_index: chunk.chunkIndex,
        content: chunk.content,
        section: chunk.section,
        page: chunk.page,
        embedding: chunk.embedding,
      }));

      const { error } = await supabase.from('document_chunks').insert(rows);
      if (error) {
        throw new Error(error.message);
      }
    },
  };
}
