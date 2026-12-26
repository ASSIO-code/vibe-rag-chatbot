import type {
  DocumentMetadata,
  DocumentSourceType,
  DocumentStatus,
} from '@/entities/document';

import { splitDocumentText } from '../model/chunker';
import type { TextEmbedder } from './embedder.server';

export interface DocumentChunkInsert {
  documentId: string;
  chunkIndex: number;
  content: string;
  section: string | null;
  page: number | null;
  embedding: number[];
}

export interface IngestRepository {
  createDocument(input: {
    sourceType: DocumentSourceType;
    metadata: DocumentMetadata;
    createdBy: string | null;
  }): Promise<{ id: string }>;
  updateDocumentStatus(
    documentId: string,
    status: DocumentStatus,
    errorMessage?: string | null,
  ): Promise<void>;
  insertChunks(chunks: DocumentChunkInsert[]): Promise<void>;
}

export interface IngestDocumentParams {
  sourceType: DocumentSourceType;
  metadata: DocumentMetadata;
  rawText: string;
  createdBy: string | null;
}

export interface IngestDocumentResult {
  documentId: string;
  chunkCount: number;
  status: DocumentStatus;
}

export async function ingestDocument(
  params: IngestDocumentParams,
  deps: {
    repository: IngestRepository;
    embedder: TextEmbedder;
  },
): Promise<IngestDocumentResult> {
  const { id: documentId } = await deps.repository.createDocument({
    sourceType: params.sourceType,
    metadata: params.metadata,
    createdBy: params.createdBy,
  });

  try {
    await deps.repository.updateDocumentStatus(documentId, 'processing', null);

    const chunks = await splitDocumentText(params.rawText);
    if (chunks.length === 0) {
      throw new Error('추출된 문서 텍스트가 비어 있습니다.');
    }

    const vectors = await deps.embedder.embedTexts(chunks.map((c) => c.content));
    const rows: DocumentChunkInsert[] = chunks.map((chunk, index) => ({
      documentId,
      chunkIndex: chunk.index,
      content: chunk.content,
      section: chunk.section,
      page: chunk.page,
      embedding: vectors[index] ?? [],
    }));

    await deps.repository.insertChunks(rows);
    await deps.repository.updateDocumentStatus(documentId, 'ready', null);

    return {
      documentId,
      chunkCount: rows.length,
      status: 'ready',
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '문서 인덱싱 중 오류가 발생했습니다.';
    await deps.repository.updateDocumentStatus(documentId, 'failed', message);
    throw error;
  }
}
