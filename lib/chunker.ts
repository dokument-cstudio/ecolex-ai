export type PageChunk = {
  page: number;
  chunkIndex: number;
  text: string;
};

export function chunkText(
  text: string,
  size = 1200,
  overlap = 150,
): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= size) return clean ? [clean] : [];
  const chunks: string[] = [];
  const step = Math.max(1, size - overlap);
  for (let i = 0; i < clean.length; i += step) {
    const slice = clean.slice(i, i + size);
    if (slice.trim()) chunks.push(slice);
    if (i + size >= clean.length) break;
  }
  return chunks;
}

export function chunkPdfByPages(
  fullText: string,
  size = 1200,
  overlap = 150,
): PageChunk[] {
  const pages = fullText.split(/\f/);
  const out: PageChunk[] = [];
  pages.forEach((pageText, pageIdx) => {
    const pieces = chunkText(pageText, size, overlap);
    pieces.forEach((piece, j) => {
      out.push({ page: pageIdx + 1, chunkIndex: j, text: piece });
    });
  });
  return out;
}
