import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';

export interface TextChunk {
  index: number;
  content: string;
  section: string | null;
  page: number | null;
}

export interface ChunkOptions {
  chunkSize?: number;
  chunkOverlap?: number;
}

const PAGE_MARKER_PATTERN = /^\[\[PAGE:(\d+)\]\]\s*$/;
const HEADING_PATTERN = /^#{1,6}\s+(.+?)\s*$/;

function parseSectionsAndPages(text: string): Array<{
  content: string;
  section: string | null;
  page: number | null;
}> {
  const lines = text.split(/\r?\n/);
  const segments: Array<{
    lines: string[];
    section: string | null;
    page: number | null;
  }> = [];

  let currentSection: string | null = null;
  let currentPage: number | null = null;
  let currentLines: string[] = [];

  const flush = () => {
    const joined = currentLines.join('\n').trim();
    if (joined) {
      segments.push({
        lines: [joined],
        section: currentSection,
        page: currentPage,
      });
    }
    currentLines = [];
  };

  for (const line of lines) {
    const pageMatch = PAGE_MARKER_PATTERN.exec(line.trim());
    if (pageMatch) {
      flush();
      currentPage = Number(pageMatch[1]);
      continue;
    }

    const headingMatch = HEADING_PATTERN.exec(line.trim());
    if (headingMatch) {
      flush();
      currentSection = headingMatch[1].trim();
      currentLines.push(line);
      continue;
    }

    currentLines.push(line);
  }

  flush();

  return segments.map((seg) => ({
    content: seg.lines.join('\n'),
    section: seg.section,
    page: seg.page,
  }));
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

  const segments = parseSectionsAndPages(normalized);
  const chunks: TextChunk[] = [];
  let index = 0;

  for (const segment of segments) {
    const docs = await splitter.createDocuments([segment.content]);
    for (const doc of docs) {
      const content = doc.pageContent.trim();
      if (!content) continue;
      chunks.push({
        index,
        content,
        section: segment.section,
        page: segment.page,
      });
      index += 1;
    }
  }

  return chunks;
}
