"use client";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useApi } from "@/lib/client";
import { roleTemplate } from "@/lib/roles";
import { IMPROVEMENTS, simulate, type SimState } from "@/lib/whatif";
import { TargetPicker, useTarget } from "@/components/TargetPicker";
import { Badge, Card, ChartTip, Field, inputCls, Notice, PageHeader, ScoreRing, SectionTitle, Spinner } from "@/components/ui";

const LV = ["None", "Beginner", "Intermediate", "Advanced"];

export default function SimulatorPage() {
  const t = useTarget();
  const ctx = useApi<{ hasResume: boolean; state: SimState }>("/api/student/context");
  const [base, setBase] = useState<SimState | null>(null);
  const [sel, setSel] = useState<string[]>(["dsa", "projects2"]);
  useEffect(() => { // eslint-disable-next-line react-hooks/set-state-in-effect
    if (ctx.data && !base) setBase(ctx.data.state); }, [ctx.data, base]);

  const req = useMemo(() => {
    const cr = t.companyObj?.profile.roles.find((r) => r.name === t.role);
    const tpl = roleTemplate(t.role);
    return { role: t.role, skills: cr?.skills ?? tpl.skills };
  }, [t.companyObj, t.role]);
  const sim = useMemo(() => (base ? simulate(base, sel, req) : null), [base, sel, req]);

  if (t.loading || ctx.loading || !base || !sim) return <Spinner />;
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const setLevel = (name: string, v: number) => setBase({ ...base, levels: { ...base.levels, [name]: v } });
  const delta = sim.after.index - sim.before.index;

  return (
    <div>
      <PageHeader title="What-If Placement Readiness Simulator" subtitle="Test how improving specific skills could change your readiness for a role — for any company." />
      <Notice tone="amber"><b>Illustrative estimates only.</b> These scores show how your skill match could change under assumptions — they are not probabilities of being hired.</Notice>
      <Card className="my-5"><div className="grid gap-4 md:grid-cols-3"><TargetPicker t={t} /></div>
        <p className="mt-3 text-xs text-slate-500">Example: choose Microsoft → Software Engineer, then tick “Improve DSA” and “Complete two relevant projects”.</p></Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <SectionTitle>1 · Choose improvements</SectionTitle>
          <div className="space-y-2">{IMPROVEMENTS.map((i) => <label key={i.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${sel.includes(i.id) ? "border-blue-400/50 bg-blue-500/10" : "border-white/10 hover:bg-white/5"}`}><input type="checkbox" checked={sel.includes(i.id)} onChange={() => toggle(i.id)} className="mt-1 accent-blue-500" /><span><span className="block text-sm text-white">{i.label}</span><span className="text-xs text-slate-500">{i.desc}</span></span></label>)}</div>
        </Card>
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <SectionTitle>2 · Results for {t.companyObj?.name ?? "general"} · {t.role}</SectionTitle>
            <div className="grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
              <div className="text-center"><ScoreRing value={sim.before.index} size={120} label="Current readiness" /><p className="mt-1 text-xs text-slate-500">Skill match {sim.before.skill}%</p></div>
              <div className="text-center"><ArrowRight className="mx-auto h-6 w-6 text-slate-500" /><p className={`text-xl font-bold ${delta > 0 ? "text-emerald-400" : "text-slate-400"}`}>{delta > 0 ? "+" : ""}{delta}</p></div>
              <div className="text-center"><ScoreRing value={sim.after.index} size={120} label="Simulated readiness" /><p className="mt-1 text-xs text-slate-500">Skill match {sim.after.skill}% ({sim.after.skill - sim.before.skill >= 0 ? "+" : ""}{sim.after.skill - sim.before.skill})</p></div>
            </div>
            <div className="mt-4 h-44"><ResponsiveContainer><BarChart data={[{ n: "Skill match", Current: sim.before.skill, Simulated: sim.after.skill }, { n: "Readiness index", Current: sim.before.index, Simulated: sim.after.index }]}><CartesianGrid stroke="rgba(255,255,255,0.06)" /><XAxis dataKey="n" /><YAxis domain={[0, 100]} /><Tooltip {...ChartTip} /><Legend /><Bar dataKey="Current" fill="#475569" radius={4} /><Bar dataKey="Simulated" fill="#3b82f6" radius={4} /></BarChart></ResponsiveContainer></div>
          </Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Card><SectionTitle>Skill improvements</SectionTitle>{sim.skillChanges.length ? <ul className="space-y-1.5 text-sm">{sim.skillChanges.map((c) => <li key={c.name} className="flex items-center justify-between rounded-lg bg-white/5 p-2"><span className="text-slate-200">{c.name}</span><span className="text-xs text-slate-400">{LV[c.before]} → <b className="text-emerald-300">{LV[c.after]}</b></span></li>)}</ul> : <p className="text-sm text-slate-500">Select improvements to see skill changes relevant to this role.</p>}</Card>
            <Card><SectionTitle>New suitable job roles</SectionTitle>{sim.newRoles.length ? <div className="flex flex-wrap gap-1.5">{sim.newRoles.map((r) => <Badge key={r.role} tone="green">{r.role} · {r.match}%</Badge>)}</div> : <p className="text-sm text-slate-500">No new roles cross the 55% threshold with these changes.</p>}
              <p className="mb-1 mt-4 text-xs text-slate-500">Best fits after improvements</p><div className="flex flex-wrap gap-1.5">{sim.roleAfter.slice(0, 4).map((r) => <Badge key={r.role} tone="violet">{r.role} · {r.match}%</Badge>)}</div></Card>
            <Card className="md:col-span-2"><SectionTitle>Recommended next steps</SectionTitle><ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">{sim.next.map((n) => <li key={n}>{n}</li>)}<li>Turn the plan into weekly goals in <Link href={`/roadmap?company=${t.company}&role=${encodeURIComponent(t.role)}`} className="text-blue-300 underline">Career Roadmap</Link>.</li></ul></Card>
          </div>
        </div>
      </div>

      <Card className="mt-6">
        <SectionTitle hint={ctx.data?.hasResume ? "Initialised from your resume & profile" : "No resume found — set your levels manually"}>Your current profile (editable)</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Projects"><input type="number" min={0} max={10} className={inputCls} value={base.projects} onChange={(e) => setBase({ ...base, projects: Number(e.target.value) })} /></Field>
          <Field label="Internships"><input type="number" min={0} max={5} className={inputCls} value={base.internships} onChange={(e) => setBase({ ...base, internships: Number(e.target.value) })} /></Field>
          <Field label="Certifications"><input type="number" min={0} max={10} className={inputCls} value={base.certs} onChange={(e) => setBase({ ...base, certs: Number(e.target.value) })} /></Field>
          <Field label="Communication"><select className={inputCls} value={base.comm} onChange={(e) => setBase({ ...base, comm: Number(e.target.value), levels: { ...base.levels, Communication: Number(e.target.value) } })}>{[1, 2, 3].map((n) => <option key={n} value={n}>{LV[n]}</option>)}</select></Field>
          <label className="flex items-end gap-2 pb-2 text-sm text-slate-300"><input type="checkbox" checked={base.portfolio} onChange={(e) => setBase({ ...base, portfolio: e.target.checked })} /> Has portfolio / GitHub</label>
        </div>
        <p className="mb-2 mt-4 text-xs text-slate-500">Skill levels for this role</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{req.skills.slice(0, 12).map((s) => <label key={s.name} className="flex items-center justify-between gap-2 rounded-lg bg-white/5 px-3 py-1.5 text-sm text-slate-300">{s.name}<select className="rounded bg-transparent text-xs text-slate-200" value={base.levels[s.name] ?? 0} onChange={(e) => setLevel(s.name, Number(e.target.value))}>{LV.map((l, i) => <option key={l} value={i}>{l}</option>)}</select></label>)}</div>
      </Card>
    </div>
  );
}
