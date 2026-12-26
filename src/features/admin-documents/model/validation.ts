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

export function isSupportedDocumentFile(filename: string): boolean {
  const lower = filename.trim().toLowerCase();
  return SUPPORTED_FILE_EXTENSIONS.some((ext) => lower.endsWith(ext));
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
    } else {
      try {
        const parsed = new URL(input.url);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          errors.push('URL은 http:// 또는 https://로 시작해야 합니다.');
        }
      } catch {
        errors.push('올바른 URL 형식이 아닙니다.');
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
