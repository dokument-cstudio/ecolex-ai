import {
  ShieldCheck,
  AlertTriangle,
  Activity,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Status = "ok" | "warn" | "risk" | "info";

type CardProps = {
  title: string;
  value: string;
  delta: string;
  status: Status;
  icon: LucideIcon;
  caption: string;
};

const statusStyles: Record<
  Status,
  { ring: string; glow: string; pill: string; dot: string }
> = {
  ok: {
    ring: "ring-emerald-400/30",
    glow: "from-emerald-500/15",
    pill: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/20",
    dot: "bg-emerald-400",
  },
  warn: {
    ring: "ring-amber-400/30",
    glow: "from-amber-500/15",
    pill: "bg-amber-500/10 text-amber-300 ring-amber-400/20",
    dot: "bg-amber-400",
  },
  risk: {
    ring: "ring-rose-400/30",
    glow: "from-rose-500/15",
    pill: "bg-rose-500/10 text-rose-300 ring-rose-400/20",
    dot: "bg-rose-400",
  },
  info: {
    ring: "ring-emerald-400/20",
    glow: "from-emerald-700/20",
    pill: "bg-emerald-900/40 text-emerald-200 ring-emerald-500/15",
    dot: "bg-emerald-300",
  },
};

function Card({ title, value, delta, status, icon: Icon, caption }: CardProps) {
  const s = statusStyles[status];
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-emerald-500/10",
        "bg-gradient-to-br from-ink-900/80 to-ink-950/90 p-5",
        "ring-1",
        s.ring,
        "hover:border-emerald-500/25 transition",
      )}
    >
      <div
        className={cn(
          "absolute -top-12 -right-12 w-40 h-40 rounded-full blur-3xl bg-gradient-to-br to-transparent",
          s.glow,
        )}
      />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-emerald-300/70">
            {title}
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-emerald-50 tabular-nums">
            {value}
          </p>
        </div>
        <div className="grid place-items-center w-9 h-9 rounded-lg bg-emerald-900/60 ring-1 ring-emerald-500/20">
          <Icon className="w-4 h-4 text-emerald-300" />
        </div>
      </div>
      <div className="relative mt-4 flex items-center justify-between">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium ring-1",
            s.pill,
          )}
        >
          <span className={cn("w-1 h-1 rounded-full", s.dot)} />
          {delta}
        </span>
        <span className="text-[11px] text-emerald-300/60">{caption}</span>
      </div>
    </div>
  );
}

export function ComplianceCards() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
      <Card
        title="Compliance Score"
        value="92.4%"
        delta="+1.8% vs last audit"
        status="ok"
        icon={ShieldCheck}
        caption="EPA · CAA · CWA"
      />
      <Card
        title="Open Risks"
        value="7"
        delta="3 high severity"
        status="risk"
        icon={AlertTriangle}
        caption="Across 4 filings"
      />
      <Card
        title="Citations Indexed"
        value="12,840"
        delta="Real-time"
        status="info"
        icon={Activity}
        caption="Federal + State"
      />
      <Card
        title="Pending Reviews"
        value="3"
        delta="Due in 5 days"
        status="warn"
        icon={TrendingUp}
        caption="Awaiting counsel"
      />
    </div>
  );
}
