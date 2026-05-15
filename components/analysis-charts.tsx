"use client";

import { memo, useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Compass, ShieldAlert } from "lucide-react";
import type { ScoresByMode } from "@/components/analyzer-shell";
import type { AnalysisMode } from "@/components/mode-selector";
import type { Finding } from "@/components/analysis-result";

const EMERALD = "#10b981";
const EMERALD_GRID = "#10b98133";
const EMERALD_AXIS = "#10b98155";
const EMERALD_TICK = "#a7f3d0";
const EMERALD_TICK_MUTED = "#6ee7b7";
const INK_950 = "#020617";

const SEVERITY_COLOR: Record<"high" | "medium" | "low", string> = {
  high: "#f43f5e",
  medium: "#f59e0b",
  low: EMERALD,
};

const LENS_LABEL: Record<AnalysisMode, string> = {
  legal: "Legal",
  utilitarian: "Utilitarian",
  deontological: "Deontological",
};

type ChartTooltipPayload = {
  active?: boolean;
  payload?: Array<{ value: number; name: string; payload: Record<string, unknown> }>;
  label?: string | number;
};

function ChartCard({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: typeof Compass;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-emerald-500/15 bg-ink-900/40 p-4 flex flex-col">
      <header className="flex items-center gap-2 mb-3">
        <div className="grid place-items-center w-7 h-7 rounded-lg bg-emerald-500/15 ring-1 ring-emerald-400/30">
          <Icon className="w-3.5 h-3.5 text-emerald-300" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-emerald-50">{title}</h3>
          <p className="text-[11px] text-emerald-300/60 leading-snug">
            {subtitle}
          </p>
        </div>
      </header>
      <div className="flex-1">{children}</div>
    </div>
  );
}

function RadarTooltip({ active, payload }: ChartTooltipPayload) {
  if (!active || !payload?.length) return null;
  const datum = payload[0].payload as { lens: string; score: number; hasData: boolean };
  return (
    <div className="rounded-md border border-emerald-500/30 bg-ink-950 px-2.5 py-1.5 text-[11px] shadow-glow">
      <div className="text-emerald-200 font-medium">{datum.lens}</div>
      <div className="text-emerald-300/80 tabular-nums">
        {datum.hasData ? `${Math.round(datum.score)} / 100` : "Not yet analyzed"}
      </div>
    </div>
  );
}

function BarTooltip({ active, payload, label }: ChartTooltipPayload) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-emerald-500/30 bg-ink-950 px-2.5 py-1.5 text-[11px] shadow-glow">
      <div className="text-emerald-200 font-medium">{label}</div>
      <div className="text-emerald-300/80 tabular-nums">
        {payload[0].value} finding{payload[0].value === 1 ? "" : "s"}
      </div>
    </div>
  );
}

function AnalysisChartsImpl({
  scoresByMode,
  findings,
}: {
  scoresByMode: ScoresByMode;
  findings: Finding[];
}) {
  const radarData = useMemo(() => {
    const lenses: AnalysisMode[] = ["legal", "utilitarian", "deontological"];
    return lenses.map((lens) => ({
      lens: LENS_LABEL[lens],
      score: scoresByMode[lens] ?? 0,
      hasData: scoresByMode[lens] !== null,
    }));
  }, [scoresByMode]);

  const lensesAnalyzed = radarData.filter((d) => d.hasData).length;

  const barData = useMemo(() => {
    const counts = { high: 0, medium: 0, low: 0 };
    for (const f of findings) {
      if (f.severity in counts) {
        counts[f.severity as keyof typeof counts]++;
      }
    }
    return [
      { severity: "High", count: counts.high, fill: SEVERITY_COLOR.high },
      { severity: "Medium", count: counts.medium, fill: SEVERITY_COLOR.medium },
      { severity: "Low", count: counts.low, fill: SEVERITY_COLOR.low },
    ];
  }, [findings]);

  const totalScored = barData.reduce((s, b) => s + b.count, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <ChartCard
        icon={Compass}
        title="Lens Comparison"
        subtitle={
          lensesAnalyzed < 3
            ? `${lensesAnalyzed} of 3 lenses scored — run others to fill the radar.`
            : "All three lenses scored on this document."
        }
      >
        <ResponsiveContainer width="100%" height={240}>
          <RadarChart
            data={radarData}
            outerRadius="80%"
            margin={{ top: 8, right: 24, bottom: 8, left: 24 }}
          >
            <PolarGrid stroke={EMERALD_GRID} />
            <PolarAngleAxis
              dataKey="lens"
              tick={{ fill: EMERALD_TICK, fontSize: 11 }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, 100]}
              tick={{ fill: EMERALD_TICK_MUTED, fontSize: 9 }}
              stroke={EMERALD_GRID}
            />
            <Radar
              name="Compliance Score"
              dataKey="score"
              stroke={EMERALD}
              strokeWidth={2}
              fill={EMERALD}
              fillOpacity={0.28}
              isAnimationActive
            />
            <Tooltip content={<RadarTooltip />} cursor={false} />
          </RadarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        icon={ShieldAlert}
        title="Risk Severity Distribution"
        subtitle={
          totalScored === 0
            ? "No findings to plot under the current lens."
            : `${totalScored} finding${totalScored === 1 ? "" : "s"} grouped by severity.`
        }
      >
        <ResponsiveContainer width="100%" height={240}>
          <BarChart
            data={barData}
            margin={{ top: 8, right: 12, bottom: 4, left: -16 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={EMERALD_GRID}
              vertical={false}
            />
            <XAxis
              dataKey="severity"
              tick={{ fill: EMERALD_TICK, fontSize: 11 }}
              axisLine={{ stroke: EMERALD_AXIS }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: EMERALD_TICK_MUTED, fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip
              content={<BarTooltip />}
              cursor={{ fill: `${EMERALD}11` }}
            />
            <Bar dataKey="count" radius={[6, 6, 0, 0]}>
              {barData.map((entry, i) => (
                <Cell
                  key={i}
                  fill={entry.fill}
                  stroke={INK_950}
                  strokeWidth={1}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

export const AnalysisCharts = memo(AnalysisChartsImpl);
