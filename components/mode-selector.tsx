"use client";

import { Scale, Sigma, Compass } from "lucide-react";
import { cn } from "@/lib/utils";

export type AnalysisMode = "legal" | "utilitarian" | "deontological";

const MODES: {
  id: AnalysisMode;
  label: string;
  blurb: string;
  icon: typeof Scale;
  accent: string;
}[] = [
  {
    id: "legal",
    label: "Legal",
    blurb: "Black-letter regulation · FTC · ISO 14021",
    icon: Scale,
    accent: "from-emerald-500/25 to-emerald-700/10",
  },
  {
    id: "utilitarian",
    label: "Utilitarian",
    blurb: "Greatest good · net impact · externalities",
    icon: Sigma,
    accent: "from-teal-500/25 to-teal-700/10",
  },
  {
    id: "deontological",
    label: "Deontological",
    blurb: "Duties · integrity · categorical imperative",
    icon: Compass,
    accent: "from-cyan-500/25 to-cyan-700/10",
  },
];

export function ModeSelector({
  value,
  onChange,
  disabled,
}: {
  value: AnalysisMode;
  onChange: (m: AnalysisMode) => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="tablist"
      aria-label="Analysis mode"
      className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 rounded-2xl border border-emerald-500/15 bg-ink-900/60"
    >
      {MODES.map(({ id, label, blurb, icon: Icon, accent }) => {
        const active = value === id;
        return (
          <button
            key={id}
            role="tab"
            aria-selected={active}
            disabled={disabled}
            onClick={() => onChange(id)}
            className={cn(
              "relative group flex items-start gap-3 text-left px-3.5 py-3 rounded-xl transition-all overflow-hidden",
              active
                ? "bg-gradient-to-br ring-1 ring-emerald-400/40 shadow-glow"
                : "hover:bg-emerald-900/20 ring-1 ring-transparent",
              active && accent,
              disabled && "opacity-50 cursor-not-allowed",
            )}
          >
            <div
              className={cn(
                "grid place-items-center w-9 h-9 rounded-lg shrink-0 ring-1 transition-colors",
                active
                  ? "bg-emerald-500/20 ring-emerald-400/40"
                  : "bg-emerald-900/40 ring-emerald-500/15 group-hover:ring-emerald-500/30",
              )}
            >
              <Icon
                className={cn(
                  "w-4 h-4",
                  active ? "text-emerald-200" : "text-emerald-400/80",
                )}
              />
            </div>
            <div className="min-w-0">
              <div
                className={cn(
                  "text-sm font-semibold tracking-tight",
                  active ? "text-emerald-50" : "text-emerald-100",
                )}
              >
                {label}
              </div>
              <p className="text-[11px] leading-relaxed text-emerald-300/70 mt-0.5">
                {blurb}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
