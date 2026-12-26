import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';

export interface TextChunk {
  index: number;
  content: string;
}

export interface ChunkOptions {
  chunkSize?: number;
  chunkOverlap?: number;
}

export async function splitDocumentText(
  text: string,
  options: ChunkOptions = {},
): Promise<TextChunk[]> {
  const normalized = text.trim();
  if (!normalized) {
    return [];
  }

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: options.chunkSize ?? 800,
    chunkOverlap: options.chunkOverlap ?? 120,
  });

  const docs = await splitter.createDocuments([normalized]);
  return docs.map((doc, index) => ({
    index,
    content: doc.pageContent,
  }));
}
