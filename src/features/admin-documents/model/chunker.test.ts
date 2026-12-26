import { describe, expect, it } from 'vitest';

import { splitDocumentText } from './chunker';

describe('splitDocumentText', () => {
  it('returns an empty array for blank text', async () => {
    expect(await splitDocumentText('   \n  ')).toEqual([]);
  });

  it('splits long text into multiple ordered chunks with RecursiveCharacterTextSplitter', async () => {
    const sample = Array.from(
      { length: 20 },
      (_, idx) => `섹션 ${idx + 1}: 사내 규정 안내 문장입니다.`,
    ).join('\n\n');

    const chunks = await splitDocumentText(sample, {
      chunkSize: 120,
      chunkOverlap: 20,
    });

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0]?.index).toBe(0);
    expect(chunks[chunks.length - 1]?.index).toBe(chunks.length - 1);
  });
});
