import type { DocumentMetadata, DocumentSourceType } from '@/entities/document';

export interface DocumentInput {
  sourceType: DocumentSourceType;
  metadata: DocumentMetadata;
  content?: string;
  url?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export const SUPPORTED_FILE_EXTENSIONS = ['.pdf', '.docx', '.txt', '.md'] as const;
export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024;

export function isSupportedDocumentFile(filename: string): boolean {
  const lower = filename.trim().toLowerCase();
  return SUPPORTED_FILE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function isPrivateOrLocalHost(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, '').toLowerCase();

  if (
    host === 'localhost' ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host.endsWith('.localhost') ||
    host.startsWith('fe80:') ||
    host.startsWith('fc') ||
    host.startsWith('fd')
  ) {
    return true;
  }

  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }

  return false;
}

export function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    if (parsed.username || parsed.password) {
      return false;
    }
    if (isPrivateOrLocalHost(parsed.hostname)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function stripHtmlToText(html: string): string {
  return html
    .replace(/<(script|style|noscript)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|section|article|li|tr|h[1-6]|br)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

export function validateDocumentInput(input: DocumentInput): ValidationResult {
  const errors: string[] = [];

  if (!['file', 'url', 'text'].includes(input.sourceType)) {
    errors.push('지원하지 않는 문서 유형입니다.');
  }

  if (!input.metadata.title?.trim()) {
    errors.push('문서명을 입력해 주세요.');
  }

  if (!input.metadata.category?.trim()) {
    errors.push('카테고리를 입력해 주세요.');
  }

  if (!input.metadata.department?.trim()) {
    errors.push('적용 부서를 입력해 주세요.');
  }

  if (!input.metadata.version?.trim()) {
    errors.push('문서 버전을 입력해 주세요.');
  }

  if (!input.metadata.referenceDate?.trim()) {
    errors.push('기준일을 입력해 주세요.');
  }

  if (input.sourceType === 'text' && !input.content?.trim()) {
    errors.push('문서 본문 내용을 입력해 주세요.');
  }

  if (input.sourceType === 'url') {
    if (!input.url?.trim()) {
      errors.push('문서 URL을 입력해 주세요.');
    } else if (!isSafeExternalUrl(input.url)) {
      errors.push(
        '허용되지 않거나 올바르지 않은 URL입니다. (http/https 공개 주소만 허용)',
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
