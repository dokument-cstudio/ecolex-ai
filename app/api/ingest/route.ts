import { NextRequest, NextResponse } from "next/server";
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import { randomUUID } from "node:crypto";
import { embedText, hasGeminiKey } from "@/lib/gemini";
import {
  upsertChunks,
  findDocumentByFilename,
  hasPineconeKey,
  type VectorRecord,
} from "@/lib/vector-db";
import { chunkPdfByPages, chunkText } from "@/lib/chunker";

export const runtime = "nodejs";
export const maxDuration = 300;

export const dynamic = "force-dynamic";

const MAX_BYTES = 50 * 1024 * 1024;
// Deployment note: Vercel Hobby tier rejects request bodies > 4.5MB at the
// platform edge (before reaching this handler). On Hobby, lower MAX_BYTES to
// 4 * 1024 * 1024 here AND in components/upload-zone.tsx to keep client and
// server limits aligned. Self-hosted, Vercel Pro, Fly, Cloud Run: 50MB is fine.
const EMBED_BATCH_SIZE = 2;
const INTER_BATCH_DELAY_MS = 2000;
const EMBED_MAX_RETRIES = 5;
const GENERIC_BACKOFF_MS = 250;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const IS_DEV = process.env.NODE_ENV !== "production";
const devLog = (...args: unknown[]) => {
  if (IS_DEV) console.log(...args);
};

function isRateLimit(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const m = err.message;
  return (
    m.includes("429") ||
    /rate.?limit/i.test(m) ||
    /quota/i.test(m) ||
    /RESOURCE_EXHAUSTED/i.test(m)
  );
}

function isAuthError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const m = err.message.toLowerCase();
  return (
    m.includes("401") ||
    m.includes("403") ||
    m.includes("api key not valid") ||
    m.includes("api_key_invalid") ||
    m.includes("invalid api key") ||
    m.includes("unauthenticated") ||
    m.includes("permission_denied") ||
    m.includes("invalid authentication credentials")
  );
}

async function embedWithRetry(text: string, label: string): Promise<number[]> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < EMBED_MAX_RETRIES; attempt++) {
    try {
      return await embedText(text);
    } catch (err) {
      lastErr = err;
      if (isAuthError(err)) {
        throw err;
      }
      const rateLimited = isRateLimit(err);
      const delay = rateLimited
        ? Math.pow(2, attempt + 1) * 1000
        : GENERIC_BACKOFF_MS * Math.pow(2, attempt);
      const reason = err instanceof Error ? err.message.slice(0, 120) : "err";
      const tag = rateLimited ? "429 rate-limit" : "error";
      console.warn(
        `[/api/ingest] ${label} attempt ${attempt + 1}/${EMBED_MAX_RETRIES} ${tag}, backing off ${delay}ms — ${reason}`,
      );
      await sleep(delay);
    }
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error("Embedding failed after retries");
}

async function embedAll(
  chunks: { page: number; chunkIndex: number; text: string }[],
): Promise<number[][]> {
  const total = chunks.length;
  const totalBatches = Math.ceil(total / EMBED_BATCH_SIZE);
  const out: number[][] = new Array(total);
  devLog(
    `[/api/ingest] embedding ${total} chunks in ${totalBatches} batches of ${EMBED_BATCH_SIZE} (delay ${INTER_BATCH_DELAY_MS}ms between batches)`,
  );
  for (let b = 0; b < totalBatches; b++) {
    const start = b * EMBED_BATCH_SIZE;
    const end = Math.min(start + EMBED_BATCH_SIZE, total);
    devLog(
      `[/api/ingest] Processing batch ${b + 1}/${totalBatches} (chunks ${start}-${end - 1})...`,
    );
    const batch = chunks.slice(start, end);
    const vectors = await Promise.all(
      batch.map((c, i) =>
        embedWithRetry(c.text, `batch ${b + 1}/${totalBatches} chunk ${start + i}`),
      ),
    );
    for (let i = 0; i < vectors.length; i++) out[start + i] = vectors[i];
    const isLast = b === totalBatches - 1;
    devLog(
      `[/api/ingest] Batch ${b + 1}/${totalBatches} finished${isLast ? "" : `, waiting ${INTER_BATCH_DELAY_MS / 1000}s for next batch...`}`,
    );
    if (!isLast) await sleep(INTER_BATCH_DELAY_MS);
  }
  devLog(`[/api/ingest] embedding complete — ${total} vectors ready`);
  return out;
}

export async function POST(req: NextRequest) {
  try {
    if (!hasGeminiKey()) {
      return NextResponse.json(
        {
          error:
            "Server is missing GOOGLE_GEMINI_API_KEY (or GOOGLE_GENAI_API_KEY) in .env.local.",
        },
        { status: 503 },
      );
    }
    if (!hasPineconeKey()) {
      return NextResponse.json(
        {
          error:
            "Server is missing PINECONE_API_KEY / PINECONE_INDEX in .env.local.",
        },
        { status: 503 },
      );
    }

    let form: FormData;
    try {
      form = await req.formData();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to parse upload body.";
      return NextResponse.json(
        { error: `Upload too large or malformed: ${message}` },
        { status: 413 },
      );
    }

    const file = form.get("file");
    const jurisdiction = (form.get("jurisdiction") as string) || "federal";
    const source = (form.get("source") as string) || "user_upload";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Field 'file' is required and must be a file." },
        { status: 400 },
      );
    }
    if (file.size === 0) {
      return NextResponse.json(
        { error: "Uploaded file is empty." },
        { status: 400 },
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        {
          error: `File exceeds 50MB limit (${(file.size / 1024 / 1024).toFixed(1)}MB).`,
        },
        { status: 413 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const filename = file.name;
    const docId = randomUUID();

    let chunks: { page: number; chunkIndex: number; text: string }[] = [];
    let pageCount = 0;
    let fullText = "";

    const isPdf =
      file.type === "application/pdf" ||
      filename.toLowerCase().endsWith(".pdf");
    const isTxt =
      file.type === "text/plain" || filename.toLowerCase().endsWith(".txt");

    if (isPdf) {
      try {
        const parsed = await pdfParse(buffer);
        pageCount = parsed.numpages;
        fullText = parsed.text;
        chunks = chunkPdfByPages(parsed.text);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "PDF parsing failed.";
        return NextResponse.json(
          { error: `Could not parse PDF: ${message}` },
          { status: 422 },
        );
      }
    } else if (isTxt) {
      fullText = buffer.toString("utf-8");
      chunks = chunkText(fullText).map((text, i) => ({
        page: 1,
        chunkIndex: i,
        text,
      }));
      pageCount = 1;
    } else {
      return NextResponse.json(
        { error: `Unsupported file type: ${file.type || filename}` },
        { status: 415 },
      );
    }

    if (chunks.length === 0) {
      return NextResponse.json(
        {
          error:
            "No extractable text in file. If this is a scanned PDF, run OCR first.",
        },
        { status: 422 },
      );
    }

    try {
      const existing = await findDocumentByFilename(filename);
      if (existing.exists) {
        devLog(
          `[/api/ingest] '${filename}' already indexed (${existing.chunkCount} chunks). Skipping embedding.`,
        );
        const MAX_RETURN = 60_000;
        return NextResponse.json({
          ok: true,
          duplicate: true,
          docId: existing.docId ?? docId,
          filename,
          pageCount: existing.pageCount ?? pageCount,
          chunks: existing.chunkCount,
          preview: fullText.slice(0, 400),
          text: fullText.slice(0, MAX_RETURN),
          truncated: fullText.length > MAX_RETURN,
        });
      }
    } catch (err) {
      console.warn(
        "[/api/ingest] duplicate-check failed, proceeding with embed:",
        err instanceof Error ? err.message : err,
      );
    }

    let vectors: number[][];
    try {
      vectors = await embedAll(chunks);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Embedding failed.";
      if (isAuthError(err)) {
        return NextResponse.json(
          {
            error:
              "Configuration Error: Gemini API key is invalid or revoked. Verify GEMINI_API_KEY in .env.local and restart the server.",
          },
          { status: 503 },
        );
      }
      return NextResponse.json(
        { error: `Embedding service error: ${message}` },
        { status: 502 },
      );
    }

    const records: VectorRecord[] = chunks.map((c, i) => ({
      id: `${docId}::p${c.page}::c${c.chunkIndex}`,
      values: vectors[i],
      metadata: {
        filename,
        page: c.page,
        chunkIndex: c.chunkIndex,
        text: c.text,
        jurisdiction,
        source,
      },
    }));

    try {
      await upsertChunks(records);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Vector upsert failed.";
      if (isAuthError(err)) {
        return NextResponse.json(
          {
            error:
              "Configuration Error: Pinecone API key is invalid or revoked. Verify PINECONE_API_KEY in .env.local and restart the server.",
          },
          { status: 503 },
        );
      }
      return NextResponse.json(
        { error: `Pinecone error: ${message}` },
        { status: 502 },
      );
    }

    const MAX_RETURN = 60_000;
    return NextResponse.json({
      ok: true,
      docId,
      filename,
      pageCount,
      chunks: records.length,
      preview: fullText.slice(0, 400),
      text: fullText.slice(0, MAX_RETURN),
      truncated: fullText.length > MAX_RETURN,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[/api/ingest] failed:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
