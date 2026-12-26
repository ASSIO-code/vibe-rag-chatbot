import 'server-only';

import { ChatGoogleGenerativeAI } from '@langchain/google-genai';

import type { HistoryMessage, SourceCitation } from '@/entities/chat';
import {
  createGeminiEmbedder,
  verifyDocumentSearch,
} from '@/features/admin-documents/server';
import { getServerEnv } from '@/shared/config/env.server';

import {
  buildGeneralPrompt,
  buildRagPrompt,
  formatConversationHistory,
  toSourceCitations,
} from '../model/rag-prompt';
import { saveMessage } from './conversations.server';

export const GEMINI_CHAT_MODEL = 'gemini-3.5-flash-lite';

export interface CreateRagAnswerStreamOptions {
  conversationId?: string;
  conversationTitle?: string;
  history?: HistoryMessage[];
}

async function rewriteSearchQuery(
  model: ChatGoogleGenerativeAI,
  question: string,
  history: HistoryMessage[],
): Promise<string> {
  if (history.length === 0) {
    return question;
  }

  try {
    const recentHistory = formatConversationHistory(history, 6);
    const prompt = [
      '아래 [이전 대화]의 맥락을 참고해 [현재 질문]을 사내 문서 벡터 검색에 적합한 독립적인 한국어 검색 질의 1문장으로 바꿔 주세요.',
      '대명사("그거", "거기", "방금 말한 것" 등)가 있으면 이전 대화의 구체적인 주제·문서명·키워드로 치환하세요.',
      '이미 독립적인 질문이면 핵심 키워드를 유지해 그대로 출력하세요. 설명 없이 검색 질의 한 줄만 출력하세요.',
      '',
      '[이전 대화]',
      recentHistory,
      '',
      `[현재 질문]\n${question}`,
    ].join('\n');

    const response = await model.invoke(prompt);
    const rewritten =
      typeof response.content === 'string'
        ? response.content.trim()
        : Array.isArray(response.content)
          ? response.content
              .map((part) => (typeof part === 'string' ? part : part.text ?? ''))
              .join('')
              .trim()
          : '';

    return rewritten || question;
  } catch {
    return question;
  }
}

export function createRagAnswerStream(
  question: string,
  options: CreateRagAnswerStreamOptions = {},
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const { conversationId, conversationTitle, history = [] } = options;

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (payload: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
      };

      try {
        if (conversationId) {
          send({
            type: 'conversation',
            conversationId,
            title: conversationTitle ?? '새 대화',
          });
          await saveMessage({
            conversationId,
            role: 'user',
            content: question,
          });
        }

        const { geminiApiKey } = getServerEnv();
        const model = new ChatGoogleGenerativeAI({
          apiKey: geminiApiKey,
          model: GEMINI_CHAT_MODEL,
          temperature: 0.2,
          streaming: true,
        });

        const searchQuery = await rewriteSearchQuery(model, question, history);
        const embedder = createGeminiEmbedder();
        const matches = await verifyDocumentSearch(searchQuery, embedder, {
          matchThreshold: 0.5,
          matchCount: 5,
        });

        let sources: SourceCitation[] = [];
        let prompt: string;
        if (matches.length === 0) {
          send({ type: 'sources', sources: [] });
          prompt = buildGeneralPrompt(question, history);
        } else {
          sources = toSourceCitations(matches);
          send({ type: 'sources', sources });
          prompt = buildRagPrompt(question, matches, history);
        }

        const stream = await model.stream(prompt);
        let fullAnswer = '';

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
            fullAnswer += text;
            send({ type: 'token', content: text });
          }
        }

        if (conversationId && fullAnswer) {
          const saved = await saveMessage({
            conversationId,
            role: 'assistant',
            content: fullAnswer,
            sources,
          });
          send({ type: 'message_saved', messageId: saved.id });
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
