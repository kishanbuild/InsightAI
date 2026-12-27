export const DEFAULT_CHUNK_SIZE = 1200;
export const DEFAULT_CHUNK_OVERLAP = 200;

/**
 * Splits page text into overlapping fixed-size windows. Overlap preserves
 * semantic context across chunk boundaries, which materially improves
 * retrieval for questions that straddle two paragraphs.
 */
export function chunkText(
  text: string,
  chunkSize: number = DEFAULT_CHUNK_SIZE,
  overlap: number = DEFAULT_CHUNK_OVERLAP,
): string[] {
  if (!text) return [];
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];
  if (chunkSize <= 0) return [normalized];

  const safeOverlap = Math.min(Math.max(0, overlap), Math.max(0, chunkSize - 1));
  if (normalized.length <= chunkSize) return [normalized];

  const chunks: string[] = [];
  const step = chunkSize - safeOverlap;
  for (let start = 0; start < normalized.length; start += step) {
    const end = Math.min(start + chunkSize, normalized.length);
    const chunk = normalized.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    if (end >= normalized.length) break;
  }
  return chunks;
}

export interface PageText {
  page: number;
  text: string;
}

export interface TextChunk extends PageText {
  index: number;
}

/** Chunk every page while preserving 1-based page-number attribution. */
export function chunkPages(
  pages: PageText[],
  chunkSize: number = DEFAULT_CHUNK_SIZE,
  overlap: number = DEFAULT_CHUNK_OVERLAP,
): TextChunk[] {
  const result: TextChunk[] = [];
  for (const { page, text } of pages) {
    const pageChunks = chunkText(text, chunkSize, overlap);
    pageChunks.forEach((content, index) => {
      result.push({ page, index, text: content });
    });
  }
  return result;
}