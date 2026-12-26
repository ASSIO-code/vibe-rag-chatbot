import 'server-only';

import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';

import { getServerEnv } from '@/shared/config/env.server';

export const GEMINI_EMBEDDING_MODEL = 'gemini-embedding-2';
export const GEMINI_EMBEDDING_DIMENSIONS = 768;

export interface TextEmbedder {
  embedTexts(texts: string[]): Promise<number[][]>;
}

export function createGeminiEmbedder(): TextEmbedder {
  const { geminiApiKey } = getServerEnv();
  const embeddings = new GoogleGenerativeAIEmbeddings({
    apiKey: geminiApiKey,
    model: GEMINI_EMBEDDING_MODEL,
    outputDimensionality: GEMINI_EMBEDDING_DIMENSIONS,
  });

  return {
    async embedTexts(texts: string[]): Promise<number[][]> {
      if (texts.length === 0) {
        return [];
      }
      return embeddings.embedDocuments(texts);
    },
  };
}
