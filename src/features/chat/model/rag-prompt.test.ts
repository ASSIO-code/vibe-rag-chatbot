import { describe, expect, it } from 'vitest';

import {
  buildGeneralPrompt,
  buildRagPrompt,
  formatConversationHistory,
  toSourceCitations,
  type RetrievedChunk,
} from './rag-prompt';

const sampleChunks: RetrievedChunk[] = [
  {
    id: 'c1',
    documentId: 'd1',
    title: '연차 규정',
    content: '연차는 입사일 기준으로 부여됩니다.',
    section: '제3조',
    page: 2,
    similarity: 0.89,
  },
  {
    id: 'c2',
    documentId: 'd1',
    title: '연차 규정',
    content: '중복 섹션 청크입니다.',
    section: '제3조',
    page: 2,
    similarity: 0.84,
  },
];

describe('rag-prompt helpers', () => {
  it('deduplicates source citations by document, section, and page', () => {
    const citations = toSourceCitations(sampleChunks);
    expect(citations).toHaveLength(1);
    expect(citations[0]?.title).toBe('연차 규정');
    expect(citations[0]?.section).toBe('제3조');
  });

  it('builds a grounded prompt containing context documents and question', () => {
    const prompt = buildRagPrompt('연차는 어떻게 부여되나요?', sampleChunks);
    expect(prompt).toContain('[참고 문서]');
    expect(prompt).toContain('연차 규정');
    expect(prompt).toContain('연차는 어떻게 부여되나요?');
    expect(prompt).not.toContain('[이전 대화]');
  });

  it('includes recent conversation history in RAG and general prompts', () => {
    const history = [
      { role: 'user' as const, content: '연차 규정 알려줘' },
      { role: 'assistant' as const, content: '입사일 기준으로 부여됩니다.' },
    ];
    expect(formatConversationHistory(history)).toContain('사용자: 연차 규정 알려줘');

    const ragPrompt = buildRagPrompt('이월도 되나요?', sampleChunks, history);
    expect(ragPrompt).toContain('[이전 대화]');
    expect(ragPrompt).toContain('입사일 기준으로 부여됩니다.');

    const generalPrompt = buildGeneralPrompt('고마워요', history);
    expect(generalPrompt).toContain('[이전 대화]');
    expect(generalPrompt).toContain('질문: 고마워요');
  });
});
