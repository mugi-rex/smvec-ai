"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { AlertTriangle, Info, Loader2, ShieldCheck, Sparkles, History } from "lucide-react";

export const COLORS = ["#3b82f6", "#8b5cf6", "#22d3ee", "#f59e0b", "#10b981", "#ec4899", "#6366f1", "#14b8a6"];

export const inputCls =
  "w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-400/60 focus:ring-2 focus:ring-blue-500/20";

export function cx(...a: (string | false | null | undefined)[]) {
  return a.filter(Boolean).join(" ");
}

export function Card({ children, className, hover }: { children: ReactNode; className?: string; hover?: boolean }) {
  return <div className={cx("glass p-5", hover && "glass-hover", className)}>{children}</div>;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-3xl text-sm text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function SectionTitle({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-2">
      <h2 className="text-base font-semibold text-white">{children}</h2>
      {hint && <span className="text-xs text-slate-500">{hint}</span>}
    </div>
  );
}

export function Btn({ variant = "primary", loading, className, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" | "outline"; loading?: boolean }) {
  const v = {
    primary: "grad-bg text-white shadow-lg shadow-blue-900/30 hover:brightness-110",
    ghost: "bg-white/5 text-slate-200 hover:bg-white/10",
    outline: "border border-white/15 text-slate-200 hover:bg-white/5",
    danger: "bg-red-500/15 text-red-300 hover:bg-red-500/25 border border-red-500/20",
  }[variant];
  return (
    <button {...p} disabled={p.disabled || loading} className={cx("inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50", v, className)}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Badge({ children, tone = "blue" }: { children: ReactNode; tone?: "blue" | "violet" | "cyan" | "green" | "amber" | "red" | "slate" }) {
  const t = {
    blue: "bg-blue-500/15 text-blue-300 border-blue-500/25",
    violet: "bg-violet-500/15 text-violet-300 border-violet-500/25",
    cyan: "bg-cyan-500/15 text-cyan-300 border-cyan-500/25",
    green: "bg-emerald-500/15 text-emerald-300 border-emerald-500/25",
    amber: "bg-amber-500/15 text-amber-300 border-amber-500/25",
    red: "bg-red-500/15 text-red-300 border-red-500/25",
    slate: "bg-white/5 text-slate-300 border-white/10",
  }[tone];
  return <span className={cx("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium", t)}>{children}</span>;
}

export const DemoBadge = () => <Badge tone="amber">DEMO DATA</Badge>;
export const SampleBadge = () => <Badge tone="amber">SAMPLE</Badge>;

export function Provenance({ kind }: { kind: "verified" | "historical" | "ai" }) {
  if (kind === "verified") return <Badge tone="green"><ShieldCheck className="h-3 w-3" /> Verified source link</Badge>;
  if (kind === "historical") return <Badge tone="violet"><History className="h-3 w-3" /> Historical / publicly reported</Badge>;
  return <Badge tone="cyan"><Sparkles className="h-3 w-3" /> AI-generated suggestion</Badge>;
}

export function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-400">
      <Loader2 className="h-4 w-4 animate-spin" /> {label}
    </div>
  );
}

export function Empty({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-white/10 p-8 text-center">
      <p className="font-medium text-slate-200">{title}</p>
      {hint && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorBox({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-red-500/25 bg-red-500/10 p-3 text-sm text-red-300">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> <span>{children}</span>
    </div>
  );
}

export function Notice({ children, tone = "blue" }: { children: ReactNode; tone?: "blue" | "amber" }) {
  return (
    <div className={cx("flex items-start gap-2 rounded-lg border p-3 text-xs leading-relaxed", tone === "amber" ? "border-amber-500/25 bg-amber-500/10 text-amber-200" : "border-blue-500/20 bg-blue-500/10 text-blue-200")}>
      <Info className="mt-0.5 h-4 w-4 shrink-0" /> <div>{children}</div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-400">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-500">{hint}</span>}
    </label>
  );
}

export const scoreColor = (v: number) => (v >= 75 ? "#10b981" : v >= 55 ? "#3b82f6" : v >= 40 ? "#f59e0b" : "#ef4444");

export function ScoreRing({ value, size = 110, label, sub }: { value: number | null; size?: number; label?: string; sub?: string }) {
  const v = value ?? 0;
  const r = (size - 14) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={9} fill="none" />
          <circle cx={size / 2} cy={size / 2} r={r} stroke={value === null ? "#334155" : scoreColor(v)} strokeWidth={9} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * v) / 100} style={{ transition: "stroke-dashoffset 0.8s ease" }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-white">{value === null ? "—" : v}</span>
          {sub && <span className="text-[10px] text-slate-500">{sub}</span>}
        </div>
      </div>
      {label && <span className="mt-2 text-center text-xs text-slate-400">{label}</span>}
    </div>
  );
}

export function Bar({ label, value, right, color }: { label: ReactNode; value: number; right?: ReactNode; color?: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-slate-300">{label}</span>
        <span className="text-slate-500">{right ?? `${Math.round(value)}%`}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/8" style={{ background: "rgba(255,255,255,0.07)" }}>
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color ?? "linear-gradient(90deg,#3b82f6,#8b5cf6)" }} />
      </div>
    </div>
  );
}

export function Stat({ label, value, sub, icon }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode }) {
  return (
    <Card hover className="!p-4">
      <div className="flex items-start justify-between">
        <span className="text-xs text-slate-400">{label}</span>
        {icon && <span className="text-blue-300">{icon}</span>}
      </div>
      <div className="mt-2 text-2xl font-bold text-white">{value}</div>
      {sub && <div className="mt-1 text-xs text-slate-500">{sub}</div>}
    </Card>
  );
}

export function Tabs<T extends string>({ items, value, onChange }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="mb-5 flex flex-wrap gap-1 rounded-xl bg-white/5 p-1">
      {items.map((i) => (
        <button key={i.id} onClick={() => onChange(i.id)} className={cx("rounded-lg px-3 py-1.5 text-sm transition", value === i.id ? "grad-bg text-white shadow" : "text-slate-400 hover:text-white")}>
          {i.label}
        </button>
      ))}
    </div>
  );
}

export function Chips({ items, tone = "slate" }: { items: string[]; tone?: "blue" | "violet" | "cyan" | "green" | "amber" | "red" | "slate" }) {
  if (!items.length) return <span className="text-xs text-slate-500">None detected</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((i) => (
        <Badge key={i} tone={tone}>{i}</Badge>
      ))}
    </div>
  );
}

export function heatColor(v: number) {
  if (v >= 75) return "rgba(16,185,129,0.55)";
  if (v >= 65) return "rgba(34,211,238,0.4)";
  if (v >= 55) return "rgba(59,130,246,0.4)";
  if (v >= 45) return "rgba(245,158,11,0.5)";
  return "rgba(239,68,68,0.55)";
}

export const ChartTip = { contentStyle: { background: "#0a1020", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#e5e9f5" }, itemStyle: { color: "#e5e9f5" }, labelStyle: { color: "#94a3b8" } };
