"use client";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useApi } from "@/lib/client";
import { SKILL_CAT } from "@/lib/skills";
import type { CompanyRow } from "@/components/TargetPicker";
import { Badge, Card, Chips, COLORS, ChartTip, ErrorBox, Notice, PageHeader, SectionTitle, Spinner } from "@/components/ui";

const DEFAULT = ["google", "microsoft", "amazon", "zoho"];

export default function ComparePage() {
  const { data, loading, error } = useApi<{ companies: CompanyRow[] }>("/api/companies");
  const [sel, setSel] = useState<string[]>(DEFAULT);
  const all = data?.companies ?? [];
  const chosen = sel.map((s) => all.find((c) => c.slug === s)).filter(Boolean) as CompanyRow[];

  const skillSets = useMemo(() => chosen.map((c) => { const m = new Map<string, number>(); c.profile.roles.forEach((r) => r.skills.forEach((s) => m.set(s.name, Math.max(m.get(s.name) ?? 0, s.w)))); return m; }), [chosen]);
  const cats = Array.from(new Set(Object.values(SKILL_CAT)));
  const chartData = cats.map((cat) => ({ cat, ...Object.fromEntries(chosen.map((c, i) => [c.name, [...skillSets[i].keys()].filter((k) => SKILL_CAT[k] === cat).length])) }));
  const common = chosen.length ? [...skillSets[0].keys()].filter((k) => skillSets.every((s) => s.has(k))) : [];
  const jac = (a: Map<string, number>, b: Map<string, number>) => { const A = new Set(a.keys()), B = new Set(b.keys()); const i = [...A].filter((x) => B.has(x)).length; return Math.round((i / (A.size + B.size - i || 1)) * 100); };

  if (loading) return <Spinner />;
  if (error) return <ErrorBox>{error}</ErrorBox>;
  const toggle = (s: string) => setSel((p) => (p.includes(s) ? p.filter((x) => x !== s) : p.length >= 4 ? p : [...p, s]));

  const rows: { label: string; render: (c: CompanyRow, i: number) => React.ReactNode }[] = [
    { label: "Job roles", render: (c) => <div className="flex flex-wrap gap-1">{c.profile.roles.map((r) => <Badge key={r.name} tone="slate">{r.name}</Badge>)}</div> },
    { label: "Top technical skills", render: (_c, i) => <Chips items={[...skillSets[i].entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => x[0])} tone="blue" /> },
    { label: "Programming requirements", render: (c) => <Chips items={c.profile.programming} tone="cyan" /> },
    { label: "Eligibility criteria", render: (c) => <ul className="list-disc space-y-1 pl-4 text-xs text-slate-300">{c.profile.eligibility.slice(0, 2).map((e) => <li key={e}>{e}</li>)}</ul> },
    { label: "Recruitment stages", render: (c) => <ol className="list-decimal space-y-1 pl-4 text-xs text-slate-300">{c.profile.process.map((e) => <li key={e}>{e}</li>)}</ol> },
    { label: "Assessment pattern", render: (c) => <ul className="list-disc space-y-1 pl-4 text-xs text-slate-300">{c.profile.assessment.map((e) => <li key={e}>{e}</li>)}</ul> },
    { label: "Interview prep topics", render: (c) => <ul className="list-disc space-y-1 pl-4 text-xs text-slate-300">{c.profile.topics.slice(0, 4).map((e) => <li key={e}>{e}</li>)}</ul> },
    { label: "Fresher opportunities", render: (c) => <p className="text-xs text-slate-300">{c.profile.fresher}</p> },
    { label: "Official careers link", render: (c) => c.careersUrl ? <a href={c.careersUrl} target="_blank" rel="noreferrer" className="text-xs text-blue-300 hover:underline">{c.careersUrl.replace(/^https?:\/\//, "")}</a> : <span className="text-xs text-slate-500">—</span> },
  ];

  return (
    <div>
      <PageHeader title="Company Comparison" subtitle="Pick up to four companies to compare roles, skills, recruitment stages and preparation focus side by side." />
      <Card className="mb-6">
        <SectionTitle hint={`${sel.length}/4 selected`}>Choose companies</SectionTitle>
        <div className="flex flex-wrap gap-1.5">{all.map((c) => <button key={c.slug} onClick={() => toggle(c.slug)} className={`rounded-full border px-3 py-1 text-xs transition ${sel.includes(c.slug) ? "border-blue-400/60 bg-blue-500/25 text-white" : "border-white/10 text-slate-400 hover:text-white"}`}>{c.name}</button>)}</div>
      </Card>
      {chosen.length < 2 ? <Notice>Select at least two companies to compare.</Notice> : (
        <>
          <div className="mb-6 grid gap-4 lg:grid-cols-2">
            <Card><SectionTitle>Skill categories required (union across roles)</SectionTitle>
              <div className="h-72"><ResponsiveContainer><BarChart data={chartData}><CartesianGrid stroke="rgba(255,255,255,0.06)" /><XAxis dataKey="cat" tick={{ fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={60} /><YAxis allowDecimals={false} /><Tooltip {...ChartTip} /><Legend />{chosen.map((c, i) => <Bar key={c.slug} dataKey={c.name} fill={COLORS[i]} radius={[3, 3, 0, 0]} />)}</BarChart></ResponsiveContainer></div></Card>
            <Card><SectionTitle>Skill profile radar</SectionTitle>
              <div className="h-72"><ResponsiveContainer><RadarChart data={chartData}><PolarGrid stroke="rgba(255,255,255,0.12)" /><PolarAngleAxis dataKey="cat" tick={{ fontSize: 10, fill: "#94a3b8" }} /><Tooltip {...ChartTip} />{chosen.map((c, i) => <Radar key={c.slug} dataKey={c.name} stroke={COLORS[i]} fill={COLORS[i]} fillOpacity={0.15} />)}<Legend /></RadarChart></ResponsiveContainer></div></Card>
            <Card><SectionTitle>Skill overlap (Jaccard similarity)</SectionTitle>
              <table className="w-full text-sm"><thead><tr><th /> {chosen.map((c) => <th key={c.slug} className="px-1 text-xs text-slate-400">{c.name}</th>)}</tr></thead><tbody>{chosen.map((a, i) => <tr key={a.slug}><td className="py-1 text-xs text-slate-400">{a.name}</td>{chosen.map((b, j) => { const v = i === j ? 100 : jac(skillSets[i], skillSets[j]); return <td key={b.slug} className="p-1"><div className="rounded px-2 py-1 text-center text-xs text-white" style={{ background: `rgba(59,130,246,${0.1 + v / 160})` }}>{v}%</div></td>; })}</tr>)}</tbody></table></Card>
            <Card><SectionTitle>Skills required by all selected companies</SectionTitle><Chips items={common} tone="green" /><p className="mt-3 text-xs text-slate-500">Learning these gives the broadest coverage across your shortlisted companies.</p></Card>
          </div>
          <Card className="overflow-x-auto !p-0">
            <table className="w-full min-w-[720px] text-left">
              <thead><tr className="border-b border-white/10"><th className="w-40 p-3 text-xs text-slate-500">Criteria</th>{chosen.map((c) => <th key={c.slug} className="p-3 text-sm font-semibold text-white">{c.name}<div className="text-[10px] font-normal text-slate-500">{c.industry}</div></th>)}</tr></thead>
              <tbody>{rows.map((r) => <tr key={r.label} className="border-b border-white/5 align-top"><td className="p-3 text-xs font-medium text-slate-400">{r.label}</td>{chosen.map((c, i) => <td key={c.slug} className="p-3">{r.render(c, i)}</td>)}</tr>)}</tbody>
            </table>
          </Card>
          <div className="mt-4"><Notice tone="amber">Comparison data combines the official careers link with historical patterns and AI-generated role templates. It is guidance, not an official statement from any company.</Notice></div>
        </>
      )}
    </div>
  );
}
