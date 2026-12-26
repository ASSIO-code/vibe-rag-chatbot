import { describe, expect, it } from 'vitest';

import {
  isSafeExternalUrl,
  isSupportedDocumentFile,
  stripHtmlToText,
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

describe('isSafeExternalUrl & stripHtmlToText', () => {
  it('blocks localhost, private IP, metadata IP, and non-http protocols', () => {
    expect(isSafeExternalUrl('https://example.com/docs')).toBe(true);
    expect(isSafeExternalUrl('http://localhost:3000/api')).toBe(false);
    expect(isSafeExternalUrl('http://127.0.0.1/secret')).toBe(false);
    expect(isSafeExternalUrl('http://169.254.169.254/latest/meta-data')).toBe(false);
    expect(isSafeExternalUrl('http://192.168.1.10/admin')).toBe(false);
    expect(isSafeExternalUrl('http://10.0.0.5/internal')).toBe(false);
    expect(isSafeExternalUrl('file:///etc/passwd')).toBe(false);
    expect(isSafeExternalUrl('not-a-url')).toBe(false);
  });

  it('strips script, style, and HTML tags to readable text', () => {
    const html =
      '<html><head><style>body{color:red}</style><script>alert(1)</script></head><body><h1>보안 규정</h1><p>비밀번호는 90일마다 변경합니다.</p></body></html>';
    const text = stripHtmlToText(html);
    expect(text).toContain('보안 규정');
    expect(text).toContain('비밀번호는 90일마다 변경합니다.');
    expect(text).not.toContain('<script>');
    expect(text).not.toContain('alert(1)');
    expect(text).not.toContain('color:red');
  });
});
