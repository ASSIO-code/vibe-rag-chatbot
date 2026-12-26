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

  it('extracts markdown heading section and PDF page markers onto chunks', async () => {
    const sample = [
      '[[PAGE:1]]',
      '# 1. 비밀번호 정책',
      '비밀번호는 90일마다 변경합니다.',
      '[[PAGE:2]]',
      '## 2. 담당 부서',
      '정보보안팀(내선 1190)으로 문의합니다.',
    ].join('\n');

    const chunks = await splitDocumentText(sample);
    expect(chunks).toHaveLength(2);
    expect(chunks[0]?.section).toBe('1. 비밀번호 정책');
    expect(chunks[0]?.page).toBe(1);
    expect(chunks[1]?.section).toBe('2. 담당 부서');
    expect(chunks[1]?.page).toBe(2);
  });
});
