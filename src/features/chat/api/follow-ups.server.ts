import 'server-only';

import { ChatGoogleGenerativeAI } from '@langchain/google-genai';

import { getServerEnv } from '@/shared/config/env.server';

import { parseFollowUpSuggestions } from '../model/follow-ups';

export const GEMINI_FOLLOW_UP_MODEL = 'gemini-2.5-flash-lite';

export async function generateFollowUpSuggestions(params: {
  question: string;
  answer: string;
  snippets: string[];
}): Promise<string[]> {
  if (params.snippets.length === 0) {
    return [];
  }

  const { geminiApiKey } = getServerEnv();
  const model = new ChatGoogleGenerativeAI({
    apiKey: geminiApiKey,
    model: GEMINI_FOLLOW_UP_MODEL,
    temperature: 0.3,
  });

  const prompt = [
    '아래 [근거 문서 조각] 안에 실제 답이 존재하는 연관 추가 질문 2~3개를 한국어 JSON 배열로만 출력하세요.',
    '근거 문서 조각에 답이 없는 질문은 절대 만들지 마세요.',
    '',
    '[근거 문서 조각]',
    params.snippets.map((s, idx) => `${idx + 1}. ${s}`).join('\n'),
    '',
    `[이전 질문]\n${params.question}`,
    `[이전 답변]\n${params.answer}`,
  ].join('\n');

  const response = await model.invoke(prompt);
  const raw =
    typeof response.content === 'string'
      ? response.content
      : Array.isArray(response.content)
        ? response.content
            .map((part) => (typeof part === 'string' ? part : part.text ?? ''))
            .join('')
        : '';

  return parseFollowUpSuggestions(raw, 3);
}
