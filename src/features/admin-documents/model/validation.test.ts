import { describe, expect, it } from 'vitest';

import {
  isSupportedDocumentFile,
  validateDocumentInput,
} from './validation';

const baseMetadata = {
  title: '사내 연차 규정',
  category: '인사',
  department: 'all',
  version: '1.0',
  referenceDate: '2026-01-01',
};

describe('validateDocumentInput', () => {
  it('accepts valid text document input', () => {
    const result = validateDocumentInput({
      sourceType: 'text',
      metadata: baseMetadata,
      content: '연차 유급휴가는 입사일 기준으로 부여됩니다.',
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('rejects missing metadata fields and empty text content', () => {
    const result = validateDocumentInput({
      sourceType: 'text',
      metadata: {
        ...baseMetadata,
        title: '   ',
      },
      content: '',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(2);
  });

  it('validates url format for url source type', () => {
    expect(
      validateDocumentInput({
        sourceType: 'url',
        metadata: baseMetadata,
        url: 'https://example.com/guide',
      }).valid,
    ).toBe(true);

    expect(
      validateDocumentInput({
        sourceType: 'url',
        metadata: baseMetadata,
        url: 'ftp://example.com/guide',
      }).valid,
    ).toBe(false);
  });
});

describe('isSupportedDocumentFile', () => {
  it('accepts pdf, docx, txt, and md extensions', () => {
    expect(isSupportedDocumentFile('policy.pdf')).toBe(true);
    expect(isSupportedDocumentFile('handbook.DOCX')).toBe(true);
    expect(isSupportedDocumentFile('notes.txt')).toBe(true);
    expect(isSupportedDocumentFile('guide.md')).toBe(true);
  });

  it('rejects unsupported file extensions', () => {
    expect(isSupportedDocumentFile('archive.zip')).toBe(false);
    expect(isSupportedDocumentFile('image.png')).toBe(false);
  });
});
