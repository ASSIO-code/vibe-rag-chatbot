import 'server-only';

import { ChatGoogleGenerativeAI } from '@langchain/google-genai';

import {
  createGeminiEmbedder,
  verifyDocumentSearch,
} from '@/features/admin-documents/server';
import { getServerEnv } from '@/shared/config/env.server';

import {
  buildRagPrompt,
  toSourceCitations,
} from '../model/rag-prompt';

export const GEMINI_CHAT_MODEL = 'gemini-3.5-flash-lite';

export function createRagAnswerStream(question: string): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (payload: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
      };

      try {
        const embedder = createGeminiEmbedder();
        const matches = await verifyDocumentSearch(question, embedder, {
          matchThreshold: 0.5,
          matchCount: 5,
        });

        const { geminiApiKey } = getServerEnv();
        const model = new ChatGoogleGenerativeAI({
          apiKey: geminiApiKey,
          model: GEMINI_CHAT_MODEL,
          temperature: 0.2,
          streaming: true,
        });

        let prompt: string;
        if (matches.length === 0) {
          send({ type: 'sources', sources: [] });
          prompt = [
            '당신은 사내 지식 AI 어시스턴트입니다.',
            '현재 등록된 사내 문서에서 질문과 직접 일치하는 근거를 찾지 못했습니다.',
            '인사나 가벼운 대화에는 친절하고 자연스럽게 응답하세요.',
            '일반적인 질문에는 도움이 되게 답변하되, 사내 규정·정책·내부 수치처럼 확인되지 않은 내용은 추측하지 말고 등록된 문서에 없으므로 담당 부서에 문의해 달라고 안내하세요.',
            `질문: ${question}`,
          ].join('\n\n');
        } else {
          const sources = toSourceCitations(matches);
          send({ type: 'sources', sources });
          prompt = buildRagPrompt(question, matches);
        }

        const stream = await model.stream(prompt);

        for await (const chunk of stream) {
          const text =
            typeof chunk.content === 'string'
              ? chunk.content
              : Array.isArray(chunk.content)
                ? chunk.content
                    .map((part) => (typeof part === 'string' ? part : part.text ?? ''))
                    .join('')
                : '';

          if (text) {
            send({ type: 'token', content: text });
          }
        }

        send({ type: 'done' });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : '답변 생성 중 오류가 발생했습니다.';
        send({ type: 'error', message });
      } finally {
        try {
          controller.close();
        } catch {
          // Stream may already be closed or errored by the client.
        }
      }
    },
  });
}
