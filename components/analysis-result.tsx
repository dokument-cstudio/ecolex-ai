"use client";

import { memo, useMemo, useRef, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Info,
  CheckCircle2,
  Quote,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Gavel,
  Sigma,
  Compass,
  Sparkles,
  Download,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AnalysisMode } from "@/components/mode-selector";
import { ComplianceRoadmap } from "@/components/compliance-roadmap";
import { SourceInspector } from "@/components/source-inspector";
import { AnalysisCharts } from "@/components/analysis-charts";
import type { ScoresByMode } from "@/components/analyzer-shell";
import { exportAnalysisToPDF } from "@/lib/pdf-export";

const SEVERITY_ORDER = { high: 0, medium: 1, low: 2, info: 3 } as const;

function findCitedSources(
  finding: Finding,
  sources: SourceChunk[],
): SourceChunk[] {
  if (sources.length === 0) return [];
  const tokens =
    finding.citation?.match(/\d+\.\d+(?:\([a-z0-9]+\))*/gi) ?? [];
  if (tokens.length === 0) return [sources[0]];
  const seen = new Map<number, SourceChunk>();
  const lowered = tokens.map((t) => t.toLowerCase());
  for (const s of sources) {
    const hay = s.text.toLowerCase();
    if (lowered.some((t) => hay.includes(t))) {
      seen.set(s.rank, s);
    }
  }
  if (seen.size === 0) return [sources[0]];
  return Array.from(seen.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
}

export type Finding = {
  severity: "high" | "medium" | "low" | "info";
  category:
    | "violation_risk"
    | "ethical_concern"
    | "greenwashing"
    | "disclosure_gap"
    | "integrity_failure"
    | "externality";
  title: string;
  quote: string;
  citation: string;
  rationale: string;
  remediation: string;
};

export type Analysis = {
  mode: AnalysisMode;
  complianceScore: number;
  verdict: "sound" | "partial" | "unsound" | "greenwashing_detected";
  summary: string;
  findings: Finding[];
  citationsUsed: string[];
};

export type SourceChunk = {
  rank: number;
  score: number;
  filename: string;
  page: number;
  chunkIndex: number;
  text: string;
  citation?: string;
};

const SEVERITY: Record<
  Finding["severity"],
  { ring: string; bg: string; text: string; icon: typeof AlertOctagon; label: string }
> = {
  high: {
    ring: "ring-rose-400/30",
    bg: "bg-rose-500/10",
    text: "text-rose-300",
    icon: AlertOctagon,
    label: "High",
  },
  medium: {
    ring: "ring-amber-400/30",
    bg: "bg-amber-500/10",
    text: "text-amber-300",
    icon: AlertTriangle,
    label: "Medium",
  },
  low: {
    ring: "ring-emerald-400/30",
    bg: "bg-emerald-500/10",
    text: "text-emerald-300",
    icon: Info,
    label: "Low",
  },
  info: {
    ring: "ring-cyan-400/30",
    bg: "bg-cyan-500/10",
    text: "text-cyan-300",
    icon: Info,
    label: "Info",
  },
};

const CATEGORY_LABEL: Record<Finding["category"], string> = {
  violation_risk: "Violation Risk",
  ethical_concern: "Ethical Concern",
  greenwashing: "Greenwashing",
  disclosure_gap: "Disclosure Gap",
  integrity_failure: "Integrity Failure",
  externality: "Externality",
};

const MODE_META: Record<
  AnalysisMode,
  { label: string; icon: typeof Gavel; accent: string }
> = {
  legal: { label: "Legal Compliance", icon: Gavel, accent: "text-emerald-300" },
  utilitarian: {
    label: "Utilitarian Lens",
    icon: Sigma,
    accent: "text-teal-300",
  },
  deontological: {
    label: "Deontological Lens",
    icon: Compass,
    accent: "text-cyan-300",
  },
};

const VERDICT_STYLE: Record<
  Analysis["verdict"],
  { label: string; ring: string; text: string; bg: string }
> = {
  sound: {
    label: "Sound",
    ring: "ring-emerald-400/30",
    text: "text-emerald-200",
    bg: "bg-emerald-500/15",
  },
  partial: {
    label: "Partial",
    ring: "ring-amber-400/30",
    text: "text-amber-200",
    bg: "bg-amber-500/15",
  },
  unsound: {
    label: "Unsound",
    ring: "ring-rose-400/30",
    text: "text-rose-200",
    bg: "bg-rose-500/15",
  },
  greenwashing_detected: {
    label: "Greenwashing Detected",
    ring: "ring-rose-400/40",
    text: "text-rose-200",
    bg: "bg-rose-500/20",
  },
};

const FindingCard = memo(function FindingCard({
  f,
  idx,
  citedSources,
  onInspect,
}: {
  f: Finding;
  idx: number;
  citedSources: SourceChunk[];
  onInspect: (s: SourceChunk) => void;
}) {
  const sev = SEVERITY[f.severity];
  const Icon = sev.icon;
  const [open, setOpen] = useState(idx < 3);
  return (
    <article
      className={cn(
        "rounded-xl border border-emerald-500/10 bg-ink-900/60 ring-1 transition",
        sev.ring,
        "hover:border-emerald-500/25",
      )}
    >
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-start gap-3 px-4 py-3.5 text-left"
      >
        <div
          className={cn(
            "grid place-items-center w-8 h-8 rounded-lg ring-1 shrink-0",
            sev.bg,
            sev.ring,
          )}
        >
          <Icon className={cn("w-4 h-4", sev.text)} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={cn(
                "px-1.5 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider ring-1",
                sev.bg,
                sev.text,
                sev.ring,
              )}
            >
              {sev.label}
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider bg-emerald-900/60 text-emerald-300/80 ring-1 ring-emerald-500/15">
              {CATEGORY_LABEL[f.category]}
            </span>
            <span className="text-[11px] font-mono text-emerald-400/80">
              {f.citation}
            </span>
          </div>
          <h4 className="mt-1.5 text-sm font-semibold tracking-tight text-emerald-50 leading-snug">
            {f.title}
          </h4>
        </div>
        {open ? (
          <ChevronDown className="w-4 h-4 text-emerald-400/60 shrink-0 mt-1" />
        ) : (
          <ChevronRight className="w-4 h-4 text-emerald-400/60 shrink-0 mt-1" />
        )}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3 border-t border-emerald-500/10 pt-3">
          {f.quote && (
            <blockquote className="relative pl-4 border-l-2 border-emerald-500/40 text-sm text-emerald-100/90 italic leading-relaxed">
              <Quote className="absolute -left-1.5 top-0 w-3 h-3 text-emerald-400/60 bg-ink-900" />
              {f.quote}
            </blockquote>
          )}
          <div>
            <h5 className="text-[10px] uppercase tracking-[0.16em] text-emerald-400/70 mb-1">
              Rationale
            </h5>
            <p className="text-sm text-emerald-100/85 leading-relaxed">
              {f.rationale}
            </p>
          </div>
          <div>
            <h5 className="text-[10px] uppercase tracking-[0.16em] text-emerald-400/70 mb-1">
              Remediation
            </h5>
            <p className="text-sm text-emerald-100/85 leading-relaxed">
              {f.remediation}
            </p>
          </div>
          {citedSources.length > 0 && (
            <div>
              <h5 className="text-[10px] uppercase tracking-[0.16em] text-emerald-400/70 mb-1.5">
                Cited Sources
              </h5>
              <div className="flex flex-wrap gap-1.5">
                {citedSources.map((s) => (
                  <button
                    key={s.rank}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onInspect(s);
                    }}
                    title={`${s.filename} · p.${s.page} · score ${s.score.toFixed(3)} — click to inspect snippet`}
                    className={cn(
                      "inline-flex items-center gap-1 px-2 py-0.5 rounded-md",
                      "bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-400/30",
                      "text-[11px] font-mono tabular-nums",
                      "hover:bg-emerald-500/25 hover:ring-emerald-400/60 hover:text-emerald-100",
                      "focus:outline-none focus:ring-2 focus:ring-emerald-400/60",
                      "transition cursor-pointer",
                    )}
                  >
                    p.{s.page}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
});

function SourcePanel({ sources }: { sources: SourceChunk[] }) {
  const [open, setOpen] = useState<Record<number, boolean>>({});
  if (sources.length === 0) {
    return (
      <p className="text-xs text-emerald-400/60 italic">
        No retrieved chunks — analysis ran without retrieved context.
      </p>
    );
  }
  return (
    <ul className="space-y-1.5">
      {sources.map((s) => {
        const isOpen = open[s.rank];
        return (
          <li
            key={s.rank}
            className="rounded-lg border border-emerald-500/10 bg-ink-900/60 hover:border-emerald-500/25 transition"
          >
            <button
              onClick={() =>
                setOpen((prev) => ({ ...prev, [s.rank]: !prev[s.rank] }))
              }
              className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left"
            >
              <span className="grid place-items-center w-6 h-6 rounded-md bg-emerald-900/60 ring-1 ring-emerald-500/20 text-[10px] font-mono text-emerald-300 tabular-nums shrink-0">
                {s.rank}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-emerald-100 truncate">
                  {s.citation ?? s.filename}
                </p>
                <p className="text-[11px] text-emerald-400/60 font-mono">
                  {s.filename} · p.{s.page} · score{" "}
                  <span className="text-emerald-300/80">
                    {s.score.toFixed(3)}
                  </span>
                </p>
              </div>
              {isOpen ? (
                <ChevronDown className="w-4 h-4 text-emerald-400/60 shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-emerald-400/60 shrink-0" />
              )}
            </button>
            {isOpen && (
              <p className="px-3.5 pb-3 text-xs text-emerald-100/80 leading-relaxed border-t border-emerald-500/10 pt-2.5 font-mono whitespace-pre-wrap">
                {s.text}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function AnalysisResult({
  analysis,
  sources,
  documentName,
  scoresByMode,
}: {
  analysis: Analysis;
  sources: SourceChunk[];
  documentName?: string;
  scoresByMode?: ScoresByMode;
}) {
  const resolvedScores: ScoresByMode = scoresByMode ?? {
    legal: null,
    utilitarian: null,
    deontological: null,
    [analysis.mode]: analysis.complianceScore,
  };
  const meta = MODE_META[analysis.mode];
  const verdict = VERDICT_STYLE[analysis.verdict];
  const ModeIcon = meta.icon;

  const [inspecting, setInspecting] = useState<SourceChunk | null>(null);
  const [exporting, setExporting] = useState(false);
  const printableRef = useRef<HTMLDivElement>(null);

  const handleExport = async () => {
    if (!printableRef.current || exporting) return;
    setExporting(true);
    try {
      await exportAnalysisToPDF(printableRef.current, {
        documentName: documentName ?? "Untitled Document",
        mode: analysis.mode,
        generatedAt: new Date(),
      });
    } catch (err) {
      console.error("[PDF export] failed:", err);
      alert(
        `PDF export failed: ${err instanceof Error ? err.message : "unknown error"}`,
      );
    } finally {
      setExporting(false);
    }
  };

  const findings = useMemo(
    () => analysis.findings ?? [],
    [analysis.findings],
  );

  const grouped = useMemo(() => {
    const out: Record<Finding["severity"], Finding[]> = {
      high: [],
      medium: [],
      low: [],
      info: [],
    };
    for (const f of findings) out[f.severity]?.push(f);
    return out;
  }, [findings]);

  const recommendations = useMemo(
    () =>
      [...findings]
        .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
        .map((f) => f.remediation)
        .filter((r) => typeof r === "string" && r.trim().length > 0),
    [findings],
  );

  const citedSourcesByIdx = useMemo(() => {
    const map = new Map<number, SourceChunk[]>();
    for (let i = 0; i < findings.length; i++) {
      map.set(i, findCitedSources(findings[i], sources));
    }
    return map;
  }, [findings, sources]);

  return (
    <div className="space-y-5">
      <div
        className="flex items-center justify-end"
        data-pdf-ignore="true"
      >
        <button
          type="button"
          onClick={handleExport}
          disabled={exporting}
          className={cn(
            "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition",
            "ring-1",
            exporting
              ? "bg-emerald-500/10 ring-emerald-400/20 text-emerald-300/60 cursor-wait"
              : "bg-emerald-500/15 ring-emerald-400/40 text-emerald-100 hover:bg-emerald-500/25 hover:ring-emerald-400/60 shadow-glow",
          )}
        >
          {exporting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Generating PDF…
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              Download Report
            </>
          )}
        </button>
      </div>

      <div id="analysis-report" ref={printableRef} className="space-y-5">
      <AnalysisCharts scoresByMode={resolvedScores} findings={findings} />

      <header className="rounded-2xl border border-emerald-500/15 bg-gradient-to-br from-emerald-900/30 to-ink-950/80 p-5 ring-1 ring-emerald-400/15">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div className="flex items-start gap-3">
            <div className="grid place-items-center w-10 h-10 rounded-xl bg-emerald-900/60 ring-1 ring-emerald-400/30">
              <ModeIcon className={cn("w-5 h-5", meta.accent)} />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-emerald-300/70">
                {meta.label}
              </p>
              <h3 className="text-base font-semibold tracking-tight text-emerald-50">
                Ethical Verdict
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-[0.16em] text-emerald-400/70">
                Score
              </p>
              <p className="text-3xl font-semibold tabular-nums text-emerald-50">
                {Math.round(analysis.complianceScore)}
                <span className="text-base text-emerald-400/70">/100</span>
              </p>
            </div>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ring-1",
                verdict.bg,
                verdict.text,
                verdict.ring,
              )}
            >
              <Sparkles className="w-3 h-3" />
              {verdict.label}
            </span>
          </div>
        </div>

        <p className="mt-4 text-sm text-emerald-100/85 leading-relaxed max-w-prose">
          {analysis.summary}
        </p>
      </header>

      <ComplianceRoadmap recommendations={recommendations} />

      <section className="grid grid-cols-1 xl:grid-cols-5 gap-5">
        <div className="xl:col-span-3 space-y-3">
          <div className="flex items-baseline justify-between">
            <h3 className="text-sm font-medium text-emerald-100">
              Findings
              <span className="ml-2 text-[11px] text-emerald-400/60 font-normal">
                {findings.length} total · {grouped.high.length} high
              </span>
            </h3>
            <div className="flex gap-1.5">
              {(["high", "medium", "low", "info"] as const).map((sev) => {
                const count = grouped[sev].length;
                if (!count) return null;
                const s = SEVERITY[sev];
                return (
                  <span
                    key={sev}
                    className={cn(
                      "px-1.5 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider ring-1",
                      s.bg,
                      s.text,
                      s.ring,
                    )}
                  >
                    {count} {s.label.toLowerCase()}
                  </span>
                );
              })}
            </div>
          </div>

          {findings.length === 0 ? (
            <div className="rounded-xl border border-emerald-500/15 bg-emerald-900/20 p-6 text-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
              <p className="text-sm text-emerald-200">
                No findings under this lens.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {findings.map((f, i) => (
                <FindingCard
                  key={i}
                  f={f}
                  idx={i}
                  citedSources={citedSourcesByIdx.get(i) ?? []}
                  onInspect={setInspecting}
                />
              ))}
            </div>
          )}
        </div>

        <aside className="xl:col-span-2 space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
            <h3 className="text-sm font-medium text-emerald-100">
              Source Citations
              <span className="ml-2 text-[11px] text-emerald-400/60 font-normal">
                {sources.length} chunks retrieved
              </span>
            </h3>
          </div>
          <p className="text-[11px] text-emerald-400/60 leading-relaxed">
            The exact chunks pulled from the indexed corpus and passed as
            context to Gemini.
          </p>
          <SourcePanel sources={sources} />
        </aside>
      </section>
      </div>

      <SourceInspector
        open={inspecting !== null}
        onClose={() => setInspecting(null)}
        pageNumber={inspecting?.page ?? 0}
        content={inspecting?.text ?? ""}
      />
    </div>
  );
}
