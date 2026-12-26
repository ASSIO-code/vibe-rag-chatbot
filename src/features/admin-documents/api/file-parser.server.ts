import 'server-only';

import mammoth from 'mammoth';

export async function extractTextFromFile(
  filename: string,
  buffer: Buffer,
): Promise<string> {
  const lower = filename.trim().toLowerCase();

  if (lower.endsWith('.txt') || lower.endsWith('.md')) {
    return buffer.toString('utf-8');
  }

  if (lower.endsWith('.docx')) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  if (lower.endsWith('.pdf')) {
    const { PDFParse } = await import('pdf-parse');
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      if (Array.isArray(result.pages) && result.pages.length > 0) {
        return result.pages
          .map((page) => `[[PAGE:${page.num}]]\n${page.text.trim()}`)
          .filter((segment) => segment.trim().length > 0)
          .join('\n\n');
      }
      return result.text;
    } finally {
      await parser.destroy();
    }
  }

  throw new Error('지원하지 않는 파일 형식입니다. (.pdf, .docx, .txt, .md만 허용)');
}
