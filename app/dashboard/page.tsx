import { Sidebar } from "@/components/sidebar";
import { ComplianceCards } from "@/components/compliance-cards";
import { AnalyzerShell } from "@/components/analyzer-shell";
import { Bell, Search, Sparkles } from "lucide-react";

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen bg-ink-950 text-emerald-50">
      <Sidebar />

      <main className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 border-b border-emerald-900/40 bg-ink-950/80 backdrop-blur-xl">
          <div className="flex items-center gap-4 px-6 lg:px-10 py-4">
            <div className="flex flex-col">
              <span className="text-[11px] uppercase tracking-[0.18em] text-emerald-400/80">
                Dashboard
              </span>
              <h1 className="text-lg font-semibold tracking-tight text-emerald-50">
                Compliance & Ethics Workbench
              </h1>
            </div>

            <div className="ml-auto flex items-center gap-2.5">
              <div className="relative hidden md:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-emerald-400/60" />
                <input
                  placeholder="Search statutes, filings, citations…"
                  className="w-72 lg:w-80 pl-9 pr-3 py-2 rounded-lg bg-ink-900/80 border border-emerald-500/15 focus:border-emerald-400/50 focus:outline-none text-sm placeholder:text-emerald-400/40"
                />
              </div>
              <button className="grid place-items-center w-9 h-9 rounded-lg bg-ink-900/80 border border-emerald-500/15 hover:border-emerald-400/40 transition">
                <Bell className="w-4 h-4 text-emerald-300" />
              </button>
              <button className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-500/15 ring-1 ring-emerald-400/30 hover:bg-emerald-500/25 text-sm text-emerald-100 transition">
                <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                Ask EcoLex
              </button>
            </div>
          </div>
        </header>

        <div className="flex-1 px-6 lg:px-10 py-8 space-y-8 max-w-[1500px] mx-auto w-full">
          <section className="space-y-3.5">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="text-sm font-medium text-emerald-100">
                  Compliance Posture
                </h2>
                <p className="text-xs text-emerald-300/60">
                  Real-time signals derived from your indexed filings.
                </p>
              </div>
              <span className="text-[11px] text-emerald-400/70">
                Updated 14s ago
              </span>
            </div>
            <ComplianceCards />
          </section>

          <AnalyzerShell />
        </div>
      </main>
    </div>
  );
}
