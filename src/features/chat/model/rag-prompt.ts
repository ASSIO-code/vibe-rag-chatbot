import type { SourceCitation } from '@/entities/chat';

export interface RetrievedChunk {
  id: string;
  documentId: string;
  title: string;
  content: string;
  section: string | null;
  page: number | null;
  similarity: number;
}

export const NO_CONTEXT_ANSWER =
  '등록된 사내 문서에서 관련 근거를 찾지 못했습니다. 질문을 더 구체적으로 입력하거나 담당 부서에 문의해 주세요.';

export function toSourceCitations(chunks: RetrievedChunk[]): SourceCitation[] {
  const seen = new Set<string>();
  const citations: SourceCitation[] = [];

  for (const chunk of chunks) {
    const key = `${chunk.documentId}:${chunk.section ?? ''}:${chunk.page ?? ''}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    citations.push({
      documentId: chunk.documentId,
      title: chunk.title,
      section: chunk.section,
      page: chunk.page,
      snippet: chunk.content.slice(0, 180),
    });
  }

  return citations;
}

export function buildRagPrompt(question: string, chunks: RetrievedChunk[]): string {
  const context = chunks
    .map(
      (chunk, idx) =>
        `[문서 ${idx + 1}] ${chunk.title}\n${chunk.content}`,
    )
    .join('\n\n');

  return [
    '당신은 사내 규정과 업무 매뉴얼을 기반으로 답변하는 AI 어시스턴트입니다.',
    '반드시 아래 [참고 문서]에 명시된 내용만 근거로 답변하고, 근거가 없으면 추측하지 말고 관련 문서를 찾지 못했다고 답하세요.',
    '',
    '[참고 문서]',
    context,
    '',
    `[질문]\n${question}`,
  ].join('\n');
}
