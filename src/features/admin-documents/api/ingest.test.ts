import { describe, expect, it, vi } from 'vitest';

import { ingestDocument, type IngestRepository } from './ingest.server';

const sampleMetadata = {
  title: '보안 지침',
  category: '보안',
  department: 'all',
  version: '1.0',
  referenceDate: '2026-01-01',
};

describe('ingestDocument', () => {
  it('transitions pending -> processing -> ready and stores embedded chunks', async () => {
    const statuses: string[] = [];
    const repository: IngestRepository = {
      createDocument: vi.fn(async () => ({ id: 'doc-1' })),
      updateDocumentStatus: vi.fn(async (_id, status) => {
        statuses.push(status);
      }),
      insertChunks: vi.fn(async () => {}),
    };

    const embedder = {
      embedTexts: vi.fn(async (texts: string[]) =>
        texts.map(() => [0.1, 0.2, 0.3]),
      ),
    };

    const result = await ingestDocument(
      {
        sourceType: 'text',
        metadata: sampleMetadata,
        rawText: '비밀번호는 주기적으로 변경해야 합니다.',
        createdBy: 'admin-1',
      },
      { repository, embedder },
    );

    expect(result).toEqual({
      documentId: 'doc-1',
      chunkCount: 1,
      status: 'ready',
    });
    expect(statuses).toEqual(['processing', 'ready']);
    expect(embedder.embedTexts).toHaveBeenCalledTimes(1);
    expect(repository.insertChunks).toHaveBeenCalledTimes(1);
  });

  it('transitions to failed when embedding throws an error', async () => {
    const statuses: string[] = [];
    const repository: IngestRepository = {
      createDocument: vi.fn(async () => ({ id: 'doc-2' })),
      updateDocumentStatus: vi.fn(async (_id, status) => {
        statuses.push(status);
      }),
      insertChunks: vi.fn(async () => {}),
    };

    const embedder = {
      embedTexts: vi.fn(async () => {
        throw new Error('Gemini API error');
      }),
    };

    await expect(
      ingestDocument(
        {
          sourceType: 'text',
          metadata: sampleMetadata,
          rawText: '테스트 본문입니다.',
          createdBy: 'admin-1',
        },
        { repository, embedder },
      ),
    ).rejects.toThrow('Gemini API error');

    expect(statuses).toEqual(['processing', 'failed']);
  });
});
