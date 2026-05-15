"use client";

import {
  LayoutDashboard,
  FileSearch,
  Scale,
  ShieldCheck,
  History,
  Settings,
  Leaf,
} from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { label: "Overview", icon: LayoutDashboard, active: true },
  { label: "Documents", icon: FileSearch, active: false },
  { label: "Regulations", icon: Scale, active: false },
  { label: "Compliance", icon: ShieldCheck, active: false },
  { label: "Audit Log", icon: History, active: false },
  { label: "Settings", icon: Settings, active: false },
];

export function Sidebar() {
  return (
    <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-emerald-900/40 bg-ink-950/80 backdrop-blur-xl">
      <div className="flex items-center gap-2.5 px-6 py-6 border-b border-emerald-900/40">
        <div className="grid place-items-center w-9 h-9 rounded-lg bg-emerald-900 ring-1 ring-emerald-500/30 shadow-glow">
          <Leaf className="w-5 h-5 text-emerald-300" />
        </div>
        <div className="flex flex-col leading-tight">
          <span className="text-sm font-semibold tracking-tight text-emerald-50">
            EcoLex AI
          </span>
          <span className="text-[10px] uppercase tracking-[0.18em] text-emerald-500/80">
            Compliance Engine
          </span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {nav.map(({ label, icon: Icon, active }) => (
          <button
            key={label}
            className={cn(
              "group w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
              active
                ? "bg-emerald-900/50 text-emerald-100 ring-1 ring-emerald-500/20 shadow-inset"
                : "text-emerald-200/60 hover:bg-emerald-900/30 hover:text-emerald-100",
            )}
          >
            <Icon
              className={cn(
                "w-4 h-4 shrink-0",
                active
                  ? "text-emerald-300"
                  : "text-emerald-500/70 group-hover:text-emerald-300",
              )}
            />
            <span className="font-medium">{label}</span>
          </button>
        ))}
      </nav>

      <div className="mx-3 mb-4 rounded-xl border border-emerald-500/15 bg-gradient-to-br from-emerald-900/40 to-ink-900/60 p-4">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] uppercase tracking-[0.16em] text-emerald-300/90">
            RAG Index
          </span>
        </div>
        <p className="text-xs text-emerald-200/70 leading-relaxed">
          12,840 statutes vectorized.{" "}
          <span className="text-emerald-300">Last sync 2m ago.</span>
        </p>
      </div>
    </aside>
  );
}
