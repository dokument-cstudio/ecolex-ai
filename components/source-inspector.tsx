"use client";

import { useEffect } from "react";
import { X, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

export type SourceInspectorProps = {
  open: boolean;
  onClose: () => void;
  pageNumber: number;
  content: string;
};

export function SourceInspector({
  open,
  onClose,
  pageNumber,
  content,
}: SourceInspectorProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div
      aria-hidden={!open}
      className={cn(
        "fixed inset-0 z-50",
        open ? "pointer-events-auto" : "pointer-events-none",
      )}
    >
      <div
        onClick={onClose}
        className={cn(
          "absolute inset-0 bg-ink-950/70 backdrop-blur-sm transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0",
        )}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="source-inspector-title"
        className={cn(
          "absolute right-0 top-0 h-full w-full sm:w-[480px] max-w-full",
          "bg-ink-950 border-l border-emerald-500/20 shadow-[0_0_60px_-10px_rgba(16,185,129,0.35)]",
          "flex flex-col",
          "transition-transform duration-300 ease-out",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <header
          className={cn(
            "flex items-center gap-3 px-5 py-4",
            "border-b border-emerald-500/20",
            "bg-gradient-to-r from-emerald-900/40 via-emerald-900/20 to-transparent",
          )}
        >
          <div className="grid place-items-center w-9 h-9 rounded-xl bg-emerald-500/15 ring-1 ring-emerald-400/40">
            <FileText className="w-4 h-4 text-emerald-300" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] uppercase tracking-[0.18em] text-emerald-400/80">
              Source
            </p>
            <h2
              id="source-inspector-title"
              className="text-sm font-semibold text-emerald-50 tabular-nums"
            >
              Page {pageNumber}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close source inspector"
            className={cn(
              "grid place-items-center w-8 h-8 rounded-lg",
              "text-emerald-300/80 hover:text-emerald-100",
              "bg-ink-900/60 hover:bg-emerald-500/15",
              "ring-1 ring-emerald-500/20 hover:ring-emerald-400/50",
              "transition",
            )}
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-emerald-300/70 mb-2">
            Text Snippet
          </p>
          <div
            className={cn(
              "rounded-xl border border-emerald-500/15 bg-ink-900/60 p-4",
              "text-sm leading-relaxed text-emerald-50/90 whitespace-pre-wrap break-words font-mono",
            )}
          >
            {content || (
              <span className="text-emerald-400/50 italic">
                No content available.
              </span>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
