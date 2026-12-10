"use client";
import Link from "next/link";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, useApi } from "@/lib/client";
import { ImportPanel } from "@/components/ImportPanel";
import { Badge, Btn, Card, ChartTip, DemoBadge, ErrorBox, Field, inputCls, Notice, PageHeader, SectionTitle, Spinner, Stat, Tabs } from "@/components/ui";

type O = { counts: Record<string, number>; ai: { configured: boolean; model: string }; audit: { id: number; actorName: string | null; action: string; details: string | null; createdAt: string }[] };
type U = { id: number; name: string; email: string; role: string; isDemo: boolean; active: boolean };
type Adv = { heat: { code: string; avg: number }[]; recommendations: { area: string; avg: number; depts: string[]; actions: string[] }[]; narrative: string | null; mode: string; funnel: { code: string; placeRate: number; bottleneck: string }[] };
type T = { id: number; departmentCode: string; title: string; focusArea: string; status: string; baselineScore: number | null; currentScore: number | null; isDemo: boolean };

export default function AdminClient() {
  const [tab, setTab] = useState<"overview" | "users" | "data" | "training" | "audit">("overview");
  const ov = useApi<O>("/api/admin/overview");
  const users = useApi<{ users: U[] }>(tab === "users" ? "/api/admin/users" : null);
  const adv = useApi<Adv>(tab === "overview" ? "/api/advisor?year=all&role=all" : null);
  const trn = useApi<{ items: T[] }>(tab === "training" ? "/api/training" : null);
  const [nu, setNu] = useState({ name: "", email: "", password: "", role: "OFFICER" });
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function createUser(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    try { await api("/api/admin/users", { method: "POST", json: nu }); setNu({ name: "", email: "", password: "", role: "OFFICER" }); users.reload(); ov.reload(); setMsg("User created."); } catch (e2) { setErr((e2 as Error).message); }
  }
  async function role(id: number, r: string) { setErr(null); try { await api("/api/admin/users", { method: "PATCH", json: { id, role: r } }); users.reload(); } catch (e) { setErr((e as Error).message); } }
  async function del(id: number) { if (!confirm("Delete this user and all their data?")) return; setErr(null); try { await api(`/api/admin/users?id=${id}`, { method: "DELETE" }); users.reload(); ov.reload(); } catch (e) { setErr((e as Error).message); } }
  async function clearDemo() { if (!confirm("Remove ALL demo placement, cohort, readiness and training data? Verified data is kept.")) return; await api("/api/admin/demo", { method: "DELETE" }); ov.reload(); setMsg("Demo data removed."); }

  if (ov.loading || !ov.data) return <Spinner />;
  const c = ov.data.counts;
  return (
    <div>
      <PageHeader title="Administrator Dashboard" subtitle="Institution-wide overview, users, data management and audit trail." actions={<><Link href="/insights"><Btn variant="outline">Placement insights</Btn></Link><Link href="/officer"><Btn variant="outline">Officer dashboard</Btn></Link></>} />
      {msg && <div className="mb-3"><Notice>{msg}</Notice></div>}
      {err && <div className="mb-3"><ErrorBox>{err}</ErrorBox></div>}
      <Tabs items={[{ id: "overview", label: "Overview" }, { id: "users", label: "Users" }, { id: "data", label: "Data management" }, { id: "training", label: "Training effectiveness" }, { id: "audit", label: "Audit log" }]} value={tab} onChange={setTab} />

      {tab === "overview" && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Stat label="Students" value={c.students} /><Stat label="Placement officers" value={c.officers} /><Stat label="Resumes analysed" value={c.resumes} /><Stat label="Mock interviews" value={c.interviews} /><Stat label="Companies in directory" value={c.companies} /><Stat label="Placement records" value={c.placementRecords} sub={c.demoRecords ? <DemoBadge /> : "all verified"} /><Stat label="Recruiters" value={c.recruiters} /><Stat label="Job requirements" value={c.requirements} /></div>
          <Card><SectionTitle>System status</SectionTitle><p className="text-sm text-slate-300">AI: {ov.data.ai.configured ? <Badge tone="green">LLM connected ({ov.data.ai.model})</Badge> : <Badge tone="amber">Demo mode — set OPENAI_API_KEY</Badge>}</p></Card>
          {!adv.data ? <Spinner /> : (
            <>
              <div className="grid gap-4 lg:grid-cols-2">
                <Card><SectionTitle>Department comparison (readiness average)</SectionTitle><div className="h-64"><ResponsiveContainer><BarChart data={adv.data.heat.map((h) => ({ dept: h.code, Readiness: h.avg }))}><CartesianGrid stroke="rgba(255,255,255,0.06)" /><XAxis dataKey="dept" /><YAxis domain={[0, 100]} /><Tooltip {...ChartTip} /><Bar dataKey="Readiness" fill="#3b82f6" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>
                <Card><SectionTitle>Placement bottleneck report</SectionTitle><ul className="space-y-2 text-sm">{adv.data.funnel.map((f) => <li key={f.code} className="flex gap-3 rounded-lg bg-white/5 p-2.5"><Badge tone={f.placeRate >= 65 ? "green" : f.placeRate >= 50 ? "blue" : "red"}>{f.code} · {f.placeRate}%</Badge><span className="text-xs text-slate-400">{f.bottleneck}</span></li>)}</ul></Card>
              </div>
              <Card><SectionTitle>Institutional recommendations {adv.data.mode === "llm" ? "(AI-generated)" : "(rule-based, demo mode)"}</SectionTitle>
                {adv.data.narrative && <p className="mb-3 whitespace-pre-wrap text-sm text-slate-300">{adv.data.narrative}</p>}
                <div className="grid gap-3 md:grid-cols-3">{adv.data.recommendations.map((r) => <div key={r.area} className="rounded-lg bg-white/5 p-3"><p className="font-medium text-white">{r.area} <span className="text-xs text-slate-500">avg {r.avg}</span></p><ul className="mt-1 list-disc pl-4 text-xs text-slate-400">{r.actions.slice(0, 3).map((a) => <li key={a}>{a}</li>)}</ul></div>)}</div>
                <Link href="/advisor" className="mt-3 inline-block text-xs text-blue-300 hover:underline">Open College Improvement Advisor →</Link></Card>
            </>
          )}
        </div>
      )}

      {tab === "users" && (
        <div className="space-y-4">
          <Card><SectionTitle>Create user (officers & admins are provisioned here)</SectionTitle>
            <form onSubmit={createUser} className="grid gap-3 md:grid-cols-5"><Field label="Name"><input required className={inputCls} value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} /></Field><Field label="Email"><input required type="email" className={inputCls} value={nu.email} onChange={(e) => setNu({ ...nu, email: e.target.value })} /></Field><Field label="Temp password"><input required minLength={8} type="password" className={inputCls} value={nu.password} onChange={(e) => setNu({ ...nu, password: e.target.value })} /></Field><Field label="Role"><select className={inputCls} value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })}><option value="STUDENT">Student</option><option value="OFFICER">Placement Officer</option><option value="ADMIN">Admin</option></select></Field><div className="flex items-end"><Btn type="submit">Create</Btn></div></form></Card>
          {users.loading ? <Spinner /> : <Card className="overflow-x-auto !p-0"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr className="border-b border-white/10 text-xs text-slate-500"><th className="p-3">User</th><th>Role</th><th>Status</th><th /></tr></thead><tbody>{users.data?.users.map((u) => <tr key={u.id} className="border-b border-white/5"><td className="p-3 text-white">{u.name} {u.isDemo && <DemoBadge />}<p className="text-[11px] text-slate-500">{u.email}</p></td><td><select className="rounded bg-white/5 px-2 py-1 text-xs" value={u.role} onChange={(e) => role(u.id, e.target.value)}><option value="STUDENT">STUDENT</option><option value="OFFICER">OFFICER</option><option value="ADMIN">ADMIN</option></select></td><td>{u.active ? <Badge tone="green">Active</Badge> : <Badge tone="amber">Not activated</Badge>}</td><td className="pr-3 text-right"><Btn variant="danger" onClick={() => del(u.id)}><Trash2 className="h-4 w-4" /></Btn></td></tr>)}</tbody></table></Card>}
        </div>
      )}

      {tab === "data" && (
        <div className="space-y-4">
          <Notice tone="amber">Placement records currently stored: <b>{c.placementRecords}</b> ({c.demoRecords} DEMO). Import verified records, then remove demo data so analytics reflect only verified information.</Notice>
          <ImportPanel onDone={() => ov.reload()} />
          <Card><SectionTitle>Verified record management</SectionTitle><div className="flex flex-wrap gap-2"><Link href="/records"><Btn variant="outline">Manage placement records</Btn></Link><Link href="/officer"><Btn variant="outline">Recruiters & requirements</Btn></Link><Btn variant="danger" onClick={clearDemo}>Remove all DEMO data</Btn></div></Card>
        </div>
      )}

      {tab === "training" && (
        trn.loading ? <Spinner /> : <Card className="overflow-x-auto"><SectionTitle>Does recommended training improve results?</SectionTitle>
          <div className="mb-4 h-64"><ResponsiveContainer><BarChart data={(trn.data?.items ?? []).filter((t) => t.baselineScore !== null).map((t) => ({ name: `${t.departmentCode} · ${t.focusArea}`, Baseline: t.baselineScore, Current: t.currentScore }))}><CartesianGrid stroke="rgba(255,255,255,0.06)" /><XAxis dataKey="name" tick={{ fontSize: 10 }} /><YAxis domain={[0, 100]} /><Tooltip {...ChartTip} /><Legend /><Bar dataKey="Baseline" fill="#475569" radius={4} /><Bar dataKey="Current" fill="#10b981" radius={4} /></BarChart></ResponsiveContainer></div>
          <table className="w-full text-left text-sm"><thead><tr className="text-xs text-slate-500"><th className="p-2">Dept</th><th>Programme</th><th>Status</th><th>Change</th></tr></thead><tbody>{trn.data?.items.map((t) => { const d = t.baselineScore !== null && t.currentScore !== null ? t.currentScore - t.baselineScore : null; return <tr key={t.id} className="border-t border-white/5"><td className="p-2 text-white">{t.departmentCode}</td><td className="text-slate-300">{t.title} {t.isDemo && <DemoBadge />}</td><td><Badge tone="blue">{t.status}</Badge></td><td>{d === null ? "—" : <Badge tone={d > 0 ? "green" : "red"}>{d > 0 ? "+" : ""}{d}</Badge>}</td></tr>; })}</tbody></table>
          <p className="mt-3 text-xs text-slate-500">Create and update programmes in the <Link href="/advisor" className="text-blue-300 underline">College Improvement Advisor</Link>.</p></Card>
      )}

      {tab === "audit" && <Card><SectionTitle>Audit log (latest 25)</SectionTitle>{ov.data.audit.length ? <ul className="space-y-1.5 text-sm">{ov.data.audit.map((a) => <li key={a.id} className="flex flex-wrap gap-2 rounded-lg bg-white/5 p-2.5"><Badge tone="violet">{a.action}</Badge><span className="text-slate-300">{a.details}</span><span className="ml-auto text-[11px] text-slate-500">{a.actorName} · {new Date(a.createdAt).toLocaleString()}</span></li>)}</ul> : <p className="text-sm text-slate-500">No audit events yet.</p>}</Card>}
    </div>
  );
}
