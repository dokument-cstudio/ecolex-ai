"use client";

import { useCallback, useState } from "react";
import {
  Sparkles,
  Loader2,
  AlertCircle,
  FileText,
  Wand2,
} from "lucide-react";
import { UploadZone, type IngestedDoc } from "@/components/upload-zone";
import { ModeSelector, type AnalysisMode } from "@/components/mode-selector";
import {
  AnalysisResult,
  type Analysis,
  type SourceChunk,
} from "@/components/analysis-result";
import { cn } from "@/lib/utils";

type AnalyzeState =
  | { phase: "idle" }
  | { phase: "running" }
  | { phase: "done"; analysis: Analysis; sources: SourceChunk[] }
  | { phase: "error"; error: string };

export type ScoresByMode = Record<AnalysisMode, number | null>;

const INITIAL_SCORES: ScoresByMode = {
  legal: null,
  utilitarian: null,
  deontological: null,
};

export function AnalyzerShell() {
  const [doc, setDoc] = useState<IngestedDoc | null>(null);
  const [pasted, setPasted] = useState("");
  const [mode, setMode] = useState<AnalysisMode>("legal");
  const [state, setState] = useState<AnalyzeState>({ phase: "idle" });
  const [scoresByMode, setScoresByMode] =
    useState<ScoresByMode>(INITIAL_SCORES);

  const handleIngested = useCallback((d: IngestedDoc) => {
    setDoc(d);
    setPasted(d.text);
    setState({ phase: "idle" });
    setScoresByMode(INITIAL_SCORES);
  }, []);

  const runAnalysis = useCallback(async () => {
    const text = pasted.trim();
    if (text.length < 20) {
      setState({
        phase: "error",
        error: "Document is too short to analyze (need 20+ characters).",
      });
      return;
    }
    setState({ phase: "running" });
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, mode, topK: 8 }),
      });
      const json = await res.json();
      if (!res.ok) {
        setState({ phase: "error", error: json.error ?? `HTTP ${res.status}` });
        return;
      }
      const analysis = json.analysis as Analysis;
      setState({
        phase: "done",
        analysis,
        sources: (json.sources ?? []) as SourceChunk[],
      });
      setScoresByMode((prev) => ({
        ...prev,
        [mode]: typeof analysis.complianceScore === "number"
          ? analysis.complianceScore
          : prev[mode],
      }));
    } catch (err) {
      setState({
        phase: "error",
        error: err instanceof Error ? err.message : "Network error",
      });
    }
  }, [pasted, mode]);

  const running = state.phase === "running";
  const canAnalyze = pasted.trim().length >= 20 && !running;

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 xl:grid-cols-5 gap-5">
        <div className="xl:col-span-3 space-y-3">
          <div className="flex items-baseline justify-between">
            <div>
              <h2 className="text-sm font-medium text-emerald-100">
                Ingest a Filing
              </h2>
              <p className="text-xs text-emerald-300/60">
                PDFs are extracted, chunked per page, embedded, and indexed.
              </p>
            </div>
            <span className="text-[11px] text-emerald-400/70">
              Gemini · Pinecone
            </span>
          </div>
          <UploadZone onIngested={handleIngested} />
        </div>

        <div className="xl:col-span-2 space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-medium text-emerald-100">
              Document Under Review
            </h2>
            {doc && (
              <span className="text-[11px] text-emerald-400/70 truncate max-w-[60%]">
                <FileText className="inline w-3 h-3 mr-1" />
                {doc.filename}
              </span>
            )}
          </div>
          <div className="relative rounded-2xl border border-emerald-500/15 bg-ink-900/60 overflow-hidden">
            <textarea
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              placeholder="Upload a PDF above — or paste text here to analyze without indexing."
              spellCheck={false}
              className="w-full h-56 p-4 bg-transparent text-sm text-emerald-100 placeholder:text-emerald-400/40 font-mono leading-relaxed resize-none focus:outline-none"
            />
            <div className="flex items-center justify-between px-3.5 py-2 border-t border-emerald-500/10 bg-ink-950/60">
              <span className="text-[11px] text-emerald-400/70 tabular-nums">
                {pasted.length.toLocaleString()} chars
                {doc?.truncated && (
                  <span className="ml-2 text-amber-300/80">
                    · truncated to 60k for review
                  </span>
                )}
              </span>
              {pasted && (
                <button
                  onClick={() => setPasted("")}
                  className="text-[11px] text-emerald-400/70 hover:text-emerald-300 transition"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <div>
            <h2 className="text-sm font-medium text-emerald-100">
              Analysis Lens
            </h2>
            <p className="text-xs text-emerald-300/60">
              Each lens reframes Gemini's persona, evaluation framework, and
              verdict criteria.
            </p>
          </div>
          <button
            onClick={runAnalysis}
            disabled={!canAnalyze}
            className={cn(
              "inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition",
              canAnalyze
                ? "bg-emerald-500/20 ring-1 ring-emerald-400/40 text-emerald-100 hover:bg-emerald-500/30 shadow-glow"
                : "bg-ink-900/60 ring-1 ring-emerald-500/10 text-emerald-400/40 cursor-not-allowed",
            )}
          >
            {running ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Analyzing
              </>
            ) : (
              <>
                <Wand2 className="w-3.5 h-3.5" />
                Run Analysis
              </>
            )}
          </button>
        </div>
        <ModeSelector value={mode} onChange={setMode} disabled={running} />
      </section>

      <section className="space-y-3">
        {state.phase === "idle" && (
          <div className="rounded-2xl border border-dashed border-emerald-500/15 bg-ink-900/40 p-10 text-center">
            <Sparkles className="w-6 h-6 text-emerald-400/70 mx-auto mb-2" />
            <p className="text-sm text-emerald-200/80">
              Upload or paste a document, then run the analysis.
            </p>
            <p className="text-[11px] text-emerald-400/60 mt-1">
              Results will surface findings, severity, and source citations.
            </p>
          </div>
        )}

        {state.phase === "running" && (
          <div className="rounded-2xl border border-emerald-500/15 bg-gradient-to-br from-emerald-900/30 to-ink-950/80 p-8 text-center ring-1 ring-emerald-400/20">
            <div className="grid place-items-center w-12 h-12 rounded-2xl bg-emerald-900/60 ring-1 ring-emerald-400/30 mx-auto mb-3 shadow-glow">
              <Loader2 className="w-5 h-5 text-emerald-300 animate-spin" />
            </div>
            <p className="text-sm text-emerald-100 font-medium">
              Retrieving statutory context and reasoning under the{" "}
              <span className="capitalize text-emerald-300">{mode}</span> lens…
            </p>
            <p className="text-[11px] text-emerald-400/70 mt-1">
              Embedding query → Pinecone top-K → Gemini 1.5 Pro
            </p>
          </div>
        )}

        {state.phase === "error" && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-rose-300 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm text-rose-200 font-medium">
                Analysis failed
              </p>
              <p className="text-xs text-rose-200/80 mt-0.5">{state.error}</p>
            </div>
          </div>
        )}

        {state.phase === "done" && (
          <AnalysisResult
            analysis={state.analysis}
            sources={state.sources}
            documentName={doc?.filename}
            scoresByMode={scoresByMode}
          />
        )}
      </section>
    </div>
  );
}
