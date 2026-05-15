import { Pinecone, type Index } from "@pinecone-database/pinecone";

const apiKey = process.env.PINECONE_API_KEY;

if (!apiKey && process.env.NODE_ENV === "production") {
  throw new Error("PINECONE_API_KEY is not set");
}

export const PINECONE_INDEX =
  process.env.PINECONE_INDEX_NAME ??
  process.env.PINECONE_INDEX ??
  "ecolex-laws";

export function hasPineconeKey(): boolean {
  return Boolean(process.env.PINECONE_API_KEY);
}

let _client: Pinecone | null = null;
let _index: Index | null = null;

export function getPinecone(): Pinecone {
  if (!_client) _client = new Pinecone({ apiKey: apiKey ?? "" });
  return _client;
}

export function getIndex(): Index {
  if (!_index) _index = getPinecone().index(PINECONE_INDEX);
  return _index;
}

export type ChunkMetadata = {
  filename: string;
  page: number;
  chunkIndex: number;
  text: string;
  jurisdiction?: string;
  source?: string;
};

export type VectorRecord = {
  id: string;
  values: number[];
  metadata: ChunkMetadata;
};

export async function upsertChunks(
  records: VectorRecord[],
  namespace?: string,
): Promise<void> {
  const index = getIndex();
  const ns = namespace ? index.namespace(namespace) : index;
  const BATCH = 100;
  for (let i = 0; i < records.length; i += BATCH) {
    await ns.upsert(records.slice(i, i + BATCH));
  }
}

export async function queryByVector(
  vector: number[],
  topK = 6,
  filter?: Record<string, unknown>,
  namespace?: string,
) {
  const index = getIndex();
  const ns = namespace ? index.namespace(namespace) : index;
  return ns.query({
    vector,
    topK,
    includeMetadata: true,
    filter: filter as Parameters<typeof ns.query>[0]["filter"],
  });
}

export async function deleteByFilename(
  filename: string,
  namespace?: string,
): Promise<void> {
  const index = getIndex();
  const ns = namespace ? index.namespace(namespace) : index;
  await ns.deleteMany({ filename });
}

const INDEX_DIM = 768;

export type DocumentSummary = {
  exists: boolean;
  chunkCount: number;
  docId?: string;
  pageCount?: number;
};

export async function findDocumentByFilename(
  filename: string,
  namespace?: string,
): Promise<DocumentSummary> {
  const index = getIndex();
  const ns = namespace ? index.namespace(namespace) : index;
  const zeroVec = new Array(INDEX_DIM).fill(0);
  const res = await ns.query({
    vector: zeroVec,
    topK: 10_000,
    filter: { filename } as Parameters<typeof ns.query>[0]["filter"],
    includeMetadata: true,
  });
  const matches = res.matches ?? [];
  if (matches.length === 0) {
    return { exists: false, chunkCount: 0 };
  }
  let maxPage = 0;
  let docId: string | undefined;
  for (const m of matches) {
    const meta = (m.metadata ?? {}) as Record<string, unknown>;
    const page = Number(meta.page ?? 0);
    if (page > maxPage) maxPage = page;
    if (!docId && typeof m.id === "string") {
      const idMatch = m.id.match(/^([^:]+)::/);
      if (idMatch) docId = idMatch[1];
    }
  }
  return {
    exists: true,
    chunkCount: matches.length,
    docId,
    pageCount: maxPage || 1,
  };
}
