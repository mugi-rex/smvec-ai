"use client";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, useApi } from "@/lib/client";
import { Badge, Btn, Card, ChartTip, DemoBadge, ErrorBox, Field, heatColor, inputCls, Notice, PageHeader, SectionTitle, Spinner } from "@/components/ui";

type A = {
  heat: { code: string; name: string; scores: Record<string, number>; avg: number }[]; dims: string[]; years: string[];
  priorities: { dimension: string; avg: number; deptsBelow60: string[] }[];
  funnel: { code: string; registered: number; eligible: number; placed: number; eligRate: number; placeRate: number; bottleneck: string }[];
  recommendations: { area: string; avg: number; depts: string[]; actions: string[] }[];
  semesters: { semester: string; Technical: number; Aptitude: number; Communication: number }[];
  narrative: string | null; mode: string; demo: boolean; roles: string[];
};
type T = { id: number; departmentCode: string; title: string; description: string; focusArea: string; status: string; baselineScore: number | null; currentScore: number | null; isDemo: boolean };

export default function AdvisorClient() {
  const [year, setYear] = useState("all");
  const [role, setRole] = useState("all");
  const { data, loading, error } = useApi<A>(`/api/advisor?year=${year}&role=${encodeURIComponent(role)}`);
  const tr = useApi<{ items: T[] }>("/api/training");
  const [msg, setMsg] = useState<string | null>(null);

  async function plan(rec: A["recommendations"][number], dept: string) {
    const base = data?.heat.find((h) => h.code === dept)?.scores[rec.area] ?? null;
    await api("/api/training", { method: "POST", json: { departmentCode: dept, title: `${rec.area} programme — ${dept}`, description: rec.actions.join("; "), focusArea: rec.area, baselineScore: base } });
    setMsg(`Training planned for ${dept} (${rec.area}). Track results below.`); tr.reload();
  }
  async function patch(id: number, body: { status?: string; currentScore?: number | null }) { await api("/api/training", { method: "PATCH", json: { id, ...body } }); tr.reload(); }
  async function del(id: number) { if (confirm("Delete this training item?")) { await api(`/api/training?id=${id}`, { method: "DELETE" }); tr.reload(); } }

  return (
    <div>
      <PageHeader title="College Improvement Advisor" subtitle="Department placement-potential heatmap, bottlenecks and training recommendations from anonymised, aggregated data." actions={data?.demo ? <DemoBadge /> : undefined} />
      <Notice tone="amber"><b>Aggregated data only.</b> No individual student is identified or ranked here. {data?.demo && <>Current department scores are <b>DEMO DATA</b> for demonstration.</>}</Notice>
      <Card className="my-5"><div className="grid gap-3 sm:grid-cols-2">
        <Field label="Academic year"><select className={inputCls} value={year} onChange={(e) => setYear(e.target.value)}><option value="all">All years (average)</option>{(data?.years ?? ["2022-23", "2023-24", "2024-25"]).map((y) => <option key={y}>{y}</option>)}</select></Field>
        <Field label="Target job role (adjusts compatibility)"><select className={inputCls} value={role} onChange={(e) => setRole(e.target.value)}><option value="all">All roles</option>{(data?.roles ?? []).map((r) => <option key={r}>{r}</option>)}</select></Field>
      </div></Card>
      {loading && !data ? <Spinner /> : error || !data ? <ErrorBox>{error ?? "Failed"}</ErrorBox> : (
        <>
          <Card className="mb-4 overflow-x-auto">
            <SectionTitle hint="Darker red = needs more training">Department Placement Potential Heatmap</SectionTitle>
            <table className="w-full min-w-[760px] border-separate border-spacing-1 text-center text-xs">
              <thead><tr><th className="p-2 text-left text-slate-500">Department</th>{data.dims.map((d) => <th key={d} className="p-2 font-medium text-slate-400">{d}</th>)}<th className="p-2 text-slate-400">Avg</th></tr></thead>
              <tbody>{data.heat.map((h) => <tr key={h.code}><td className="p-2 text-left"><span className="font-semibold text-white">{h.code}</span><span className="block text-[10px] text-slate-500">{h.name}</span></td>{data.dims.map((d) => <td key={d} className="rounded-md p-2 text-sm font-semibold text-white" style={{ background: heatColor(h.scores[d]) }} title={`${h.code} · ${d}: ${h.scores[d]}`}>{h.scores[d]}</td>)}<td className="p-2 text-sm font-bold text-white">{h.avg}</td></tr>)}</tbody>
            </table>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">{[["<45", 40], ["45–54", 50], ["55–64", 60], ["65–74", 70], ["75+", 80]].map(([l, v]) => <span key={l as string} className="flex items-center gap-1"><i className="inline-block h-3 w-5 rounded" style={{ background: heatColor(v as number) }} />{l}</span>)}</div>
          </Card>

          <div className="mb-4 grid gap-4 lg:grid-cols-2">
            <Card><SectionTitle>Priority improvement areas (lowest first)</SectionTitle>
              <div className="h-72"><ResponsiveContainer><BarChart data={data.priorities} layout="vertical" margin={{ left: 40 }}><CartesianGrid stroke="rgba(255,255,255,0.06)" /><XAxis type="number" domain={[0, 100]} /><YAxis type="category" dataKey="dimension" width={140} tick={{ fontSize: 11 }} /><Tooltip {...ChartTip} /><Bar dataKey="avg" name="Avg score" fill="#8b5cf6" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></div></Card>
            <Card><SectionTitle hint="DEMO — illustrative trend">Semester-wise performance</SectionTitle>
              <div className="h-72"><ResponsiveContainer><LineChart data={data.semesters}><CartesianGrid stroke="rgba(255,255,255,0.06)" /><XAxis dataKey="semester" /><YAxis domain={[30, 100]} /><Tooltip {...ChartTip} /><Legend /><Line dataKey="Technical" stroke="#3b82f6" strokeWidth={2} /><Line dataKey="Aptitude" stroke="#22d3ee" strokeWidth={2} /><Line dataKey="Communication" stroke="#f59e0b" strokeWidth={2} /></LineChart></ResponsiveContainer></div></Card>
          </div>

          <Card className="mb-4 overflow-x-auto"><SectionTitle>Placement bottleneck analysis</SectionTitle>
            <table className="w-full min-w-[720px] text-left text-sm"><thead><tr className="text-xs text-slate-500"><th className="p-2">Dept</th><th>Registered</th><th>Eligible</th><th>Placed</th><th>Eligibility</th><th>Placement</th><th>Bottleneck</th></tr></thead>
              <tbody>{data.funnel.map((f) => <tr key={f.code} className="border-t border-white/5"><td className="p-2 font-medium text-white">{f.code}</td><td>{f.registered}</td><td>{f.eligible}</td><td>{f.placed}</td><td>{f.eligRate}%</td><td><Badge tone={f.placeRate >= 65 ? "green" : f.placeRate >= 50 ? "blue" : "red"}>{f.placeRate}%</Badge></td><td className="text-xs text-slate-400">{f.bottleneck}</td></tr>)}</tbody></table></Card>

          <SectionTitle>Training recommendations</SectionTitle>
          {msg && <div className="mb-3"><Notice>{msg}</Notice></div>}
          <div className="mb-4 grid gap-4 lg:grid-cols-3">
            {data.recommendations.map((r) => <RecCard key={r.area} r={r} data={data} onPlan={plan} />)}
          </div>
          <Card className="mb-4"><SectionTitle>Suggested placement enhancement strategies</SectionTitle>
            {data.narrative ? <p className="whitespace-pre-wrap text-sm text-slate-300">{data.narrative}</p> : <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-300"><li>Run a department-wise diagnostic every semester and track the heatmap against the previous one.</li><li>Pair every weak dimension with a measurable training programme (below) and review results after 8–12 weeks.</li><li>Align electives and certifications to roles with demonstrated demand in recent recruitment records.</li><li>Use Resume Analyzer + AI Mock Interviews as low-cost practice at scale, with faculty mentors reviewing outcomes.</li><li className="text-slate-500">Demo mode: set OPENAI_API_KEY for an AI-written institutional narrative based on these aggregates.</li></ul>}</Card>

          <Card className="overflow-x-auto"><SectionTitle>Training effectiveness tracker</SectionTitle>
            {!tr.data?.items.length ? <p className="text-sm text-slate-500">No training programmes yet. Plan one from a recommendation above.</p> : (
              <table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="text-xs text-slate-500"><th className="p-2">Dept</th><th>Programme</th><th>Status</th><th>Baseline</th><th>Current</th><th>Change</th><th /></tr></thead>
                <tbody>{tr.data.items.map((t) => { const d = t.baselineScore !== null && t.currentScore !== null ? t.currentScore - t.baselineScore : null; return (
                  <tr key={t.id} className="border-t border-white/5 align-top"><td className="p-2 font-medium text-white">{t.departmentCode}</td><td className="max-w-64 py-2 text-slate-300">{t.title}{t.isDemo && <> <DemoBadge /></>}<p className="text-[11px] text-slate-500">{t.focusArea}</p></td>
                    <td><select className="rounded bg-white/5 px-2 py-1 text-xs" value={t.status} onChange={(e) => patch(t.id, { status: e.target.value })}>{["PLANNED", "ACTIVE", "COMPLETED"].map((s) => <option key={s}>{s}</option>)}</select></td><td>{t.baselineScore ?? "—"}</td>
                    <td><input type="number" min={0} max={100} className="w-16 rounded bg-white/5 px-2 py-1 text-xs" defaultValue={t.currentScore ?? ""} onBlur={(e) => e.target.value !== "" && Number(e.target.value) !== t.currentScore && patch(t.id, { currentScore: Number(e.target.value) })} /></td>
                    <td>{d === null ? "—" : <Badge tone={d > 0 ? "green" : d < 0 ? "red" : "slate"}>{d > 0 ? "+" : ""}{d}</Badge>}</td><td><Btn variant="danger" onClick={() => del(t.id)}>✕</Btn></td></tr>); })}</tbody></table>)}
            <p className="mt-2 text-[11px] text-slate-500">Update “Current” with the latest assessed score for the focus area to measure whether the training improves results.</p></Card>
        </>
      )}
    </div>
  );
}

function RecCard({ r, data, onPlan }: { r: A["recommendations"][number]; data: A; onPlan: (r: A["recommendations"][number], d: string) => void }) {
  const lowest = [...data.heat].sort((a, b) => a.scores[r.area] - b.scores[r.area])[0]?.code ?? "CSE";
  const [dept, setDept] = useState(r.depts[0] ?? lowest);
  return (
    <Card hover>
      <div className="flex items-center justify-between"><h3 className="font-semibold text-white">{r.area}</h3><Badge tone="amber">avg {r.avg}</Badge></div>
      <p className="mt-1 text-xs text-slate-500">Below 60 in: {r.depts.length ? r.depts.join(", ") : "none"}</p>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-300">{r.actions.map((a) => <li key={a}>{a}</li>)}</ul>
      <div className="mt-4 flex gap-2"><select className={`${inputCls} !w-auto`} value={dept} onChange={(e) => setDept(e.target.value)}>{data.heat.map((h) => <option key={h.code}>{h.code}</option>)}</select><Btn onClick={() => onPlan(r, dept)}>Plan training</Btn></div>
    </Card>
  );
}
