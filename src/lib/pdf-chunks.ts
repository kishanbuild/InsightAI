/**
 * Splits extracted PDF page text into overlapping segments bounded by character length
 * so semantic search retrieves focused excerpts rather than entire multi-thousand-token pages.
 */
export function chunkText(
  text: string,
  maxChars = 1200,
  overlapChars = 200
): string[] {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return [];
  if (normalized.length <= maxChars) return [normalized];

  const safeOverlap = Math.min(overlapChars, Math.floor(maxChars / 2));
  const step = Math.max(1, maxChars - safeOverlap);
  const chunks: string[] = [];

  for (let start = 0; start < normalized.length; start += step) {
    let end = Math.min(normalized.length, start + maxChars);

    // Prefer splitting cleanly on whitespace boundaries when not at the tail
    if (end < normalized.length) {
      const lastSpace = normalized.lastIndexOf(" ", end);
      if (lastSpace > start + Math.floor(maxChars * 0.5)) {
        end = lastSpace;
      }
    }

    const slice = normalized.slice(start, end).trim();
    if (slice) chunks.push(slice);
    if (end >= normalized.length) break;
  }

  return chunks;
}

