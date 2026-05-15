"use client";

import { useCallback, useState } from "react";
import {
  UploadCloud,
  FileText,
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Status = "queued" | "uploading" | "indexed" | "error";

export type IngestedDoc = {
  docId: string;
  filename: string;
  pageCount: number;
  chunks: number;
  text: string;
  truncated: boolean;
};

type UploadedFile = {
  id: string;
  name: string;
  size: number;
  status: Status;
  pageCount?: number;
  chunks?: number;
  error?: string;
};

// Keep this in sync with MAX_BYTES in app/api/ingest/route.ts.
// On Vercel Hobby (4.5MB body limit), lower BOTH to 4 * 1024 * 1024.
const MAX_BYTES = 50 * 1024 * 1024;

export function UploadZone({
  onIngested,
}: {
  onIngested?: (doc: IngestedDoc) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState<UploadedFile[]>([]);

  const update = useCallback((id: string, patch: Partial<UploadedFile>) => {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  }, []);

  const ingestOne = useCallback(
    async (file: File, id: string) => {
      if (file.size > MAX_BYTES) {
        update(id, {
          status: "error",
          error: `File exceeds 50MB limit (${(file.size / 1024 / 1024).toFixed(1)}MB).`,
        });
        return;
      }
      update(id, { status: "uploading" });
      const fd = new FormData();
      fd.append("file", file);
      try {
        const res = await fetch("/api/ingest", { method: "POST", body: fd });
        let json: { ok?: boolean; error?: string } & Record<string, unknown> =
          {};
        try {
          json = await res.json();
        } catch {
          json = {};
        }
        if (!res.ok || !json.ok) {
          const reason =
            json.error ||
            (res.status === 413
              ? "File too large for server."
              : res.status === 503
                ? "Server is missing required API keys."
                : `HTTP ${res.status} ${res.statusText || ""}`.trim());
          update(id, { status: "error", error: reason });
          return;
        }
        update(id, {
          status: "indexed",
          pageCount: json.pageCount as number,
          chunks: json.chunks as number,
        });
        onIngested?.({
          docId: json.docId as string,
          filename: json.filename as string,
          pageCount: json.pageCount as number,
          chunks: json.chunks as number,
          text: (json.text as string) ?? "",
          truncated: !!json.truncated,
        });
      } catch (err) {
        update(id, {
          status: "error",
          error:
            err instanceof Error
              ? `Network error: ${err.message}`
              : "Network error",
        });
      }
    },
    [update, onIngested],
  );

  const ingest = useCallback(
    (incoming: FileList | File[]) => {
      const arr = Array.from(incoming);
      const next: UploadedFile[] = arr.map((f) => ({
        id: `${f.name}-${f.size}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: f.name,
        size: f.size,
        status: "queued",
      }));
      setFiles((prev) => [...next, ...prev].slice(0, 8));
      next.forEach((meta, i) => void ingestOne(arr[i], meta.id));
    },
    [ingestOne],
  );

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragging(false);
      if (e.dataTransfer.files?.length) ingest(e.dataTransfer.files);
    },
    [ingest],
  );

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "relative overflow-hidden rounded-2xl border border-dashed transition-all",
          "bg-gradient-to-br from-emerald-900/30 via-ink-900/40 to-ink-950/60",
          dragging
            ? "border-emerald-400/60 shadow-glow"
            : "border-emerald-500/20 hover:border-emerald-500/40",
        )}
      >
        <div
          className="absolute inset-0 opacity-30 bg-grid-emerald"
          style={{ backgroundSize: "32px 32px" }}
        />
        <div className="absolute inset-0 bg-emerald-radial pointer-events-none" />

        <label className="relative flex flex-col items-center justify-center px-8 py-12 cursor-pointer">
          <div className="grid place-items-center w-14 h-14 rounded-2xl bg-emerald-900/60 ring-1 ring-emerald-500/30 shadow-glow mb-4">
            <UploadCloud className="w-7 h-7 text-emerald-300" />
          </div>
          <h3 className="text-base font-semibold text-emerald-50 tracking-tight">
            Drop a filing to analyze
          </h3>
          <p className="mt-1 text-sm text-emerald-200/60 text-center max-w-sm">
            PDF or TXT · Up to 50MB · Cross-checked against the indexed
            regulatory corpus
          </p>
          <span className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500/10 ring-1 ring-emerald-400/30 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20 transition">
            Select files
          </span>
          <input
            type="file"
            multiple
            accept=".pdf,.txt,application/pdf,text/plain"
            className="hidden"
            onChange={(e) => e.target.files && ingest(e.target.files)}
          />
        </label>
      </div>

      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((f) => (
            <li
              key={f.id}
              className="group flex flex-col gap-1 px-3.5 py-2.5 rounded-lg bg-ink-900/60 border border-emerald-500/10 hover:border-emerald-500/30 transition"
            >
              <div className="flex items-center gap-3">
                <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="flex-1 text-sm text-emerald-100 truncate">
                  {f.name}
                </span>
                <span className="text-[11px] text-emerald-300/60 tabular-nums">
                  {(f.size / 1024).toFixed(1)} KB
                </span>

                {f.status === "queued" && (
                  <span className="text-[11px] text-emerald-300/70">
                    Queued
                  </span>
                )}
                {f.status === "uploading" && (
                  <span className="flex items-center gap-1.5 text-[11px] text-emerald-300">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Embedding
                  </span>
                )}
                {f.status === "indexed" && (
                  <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/20">
                    <CheckCircle2 className="w-3 h-3" />
                    {f.chunks} chunks · {f.pageCount}p
                  </span>
                )}
                {f.status === "error" && (
                  <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider bg-rose-500/15 text-rose-300 ring-1 ring-rose-400/20">
                    <AlertCircle className="w-3 h-3" />
                    Failed
                  </span>
                )}

                <button
                  onClick={() =>
                    setFiles((prev) => prev.filter((x) => x.id !== f.id))
                  }
                  className="opacity-0 group-hover:opacity-100 text-emerald-400/60 hover:text-emerald-300 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {f.status === "error" && f.error && (
                <p className="pl-7 text-[11px] leading-snug text-rose-300/90 break-words">
                  {f.error}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
