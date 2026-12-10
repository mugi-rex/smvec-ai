"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Bar as RBar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, useApi } from "@/lib/client";
import { SKILLS } from "@/lib/skills";
import { TargetPicker, useTarget } from "@/components/TargetPicker";
import { Badge, Btn, Card, Chips, ChartTip, Empty, ErrorBox, Field, inputCls, Notice, PageHeader, ScoreRing, SectionTitle, Spinner } from "@/components/ui";

type Item = { name: string; cat: string; w: number; have: number; need: number; status: string };
type G = { company: { name: string } | null; role: string; hasResume: boolean; levels: Record<string, number>; gap: { matchPercent: number; items: Item[]; strong: Item[]; weak: Item[]; missing: Item[]; priority: Item[]; emerging: string[] }; recommendedProjects: string[]; certifications: string[]; resources: { skill: string; title: string; url: string }[] };
const LV = ["None", "Beginner", "Intermediate", "Advanced"];

export default function SkillsPage() {
  const t = useTarget();
  const prof = useApi<{ profile: { skills: { name: string; level: number }[] } }>("/api/profile");
  const [jd, setJd] = useState("");
  const [g, setG] = useState<G | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [newSkill, setNewSkill] = useState("Python");
  const [newLevel, setNewLevel] = useState(1);

  useEffect(() => { // eslint-disable-next-line react-hooks/set-state-in-effect
    setJd(sessionStorage.getItem("smvec_jd") ?? ""); }, []);

  async function load() {
    setBusy(true); setErr(null);
    try { setG(await api<G>(`/api/skills?company=${t.company || "none"}&role=${encodeURIComponent(t.role)}${jd ? `&jd=${encodeURIComponent(jd.slice(0, 4000))}` : ""}`)); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  useEffect(() => { if (t.ready) load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [t.ready, t.company, t.role]);

  async function saveSkill(name: string, level: number) {
    const cur = prof.data?.profile.skills ?? [];
    const next = [...cur.filter((s) => s.name !== name), { name, level }];
    await api("/api/profile", { method: "PUT", json: { skills: next } });
    await prof.reload(); await load();
  }
  const manual = prof.data?.profile.skills ?? [];

  if (t.loading) return <Spinner />;
  const chart = g?.gap.items.slice(0, 14).map((i) => ({ name: i.name, "Your level": i.have, "Required level": i.need })) ?? [];

  return (
    <div>
      <PageHeader title="AI Skill Gap Detector" subtitle="Compare your skills (from your resume and manual entries) with the requirements of a company role." />
      <Card className="mb-6">
        <div className="grid gap-4 md:grid-cols-3"><TargetPicker t={t} /><div className="flex items-end"><Btn onClick={load} loading={busy}>Analyze</Btn></div>
          <div className="md:col-span-3"><Field label="Job description (optional)"><textarea className={inputCls} rows={3} value={jd} onChange={(e) => setJd(e.target.value)} /></Field></div></div>
      </Card>
      {err && <ErrorBox>{err}</ErrorBox>}
      {g && (
        <>
          {!g.hasResume && manual.length === 0 && <div className="mb-4"><Notice tone="amber">No resume or manual skills found yet — results show everything as missing. <Link href="/resume" className="underline">Upload a resume</Link> or add skills below.</Notice></div>}
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="flex flex-col items-center justify-center"><ScoreRing value={g.gap.matchPercent} size={140} label={`Skill match for ${g.company ? g.company.name + " · " : ""}${g.role}`} sub="%" />
              <div className="mt-3 flex gap-2 text-xs"><Badge tone="green">{g.gap.strong.length} strong</Badge><Badge tone="amber">{g.gap.weak.length} weak</Badge><Badge tone="red">{g.gap.missing.length} missing</Badge></div></Card>
            <Card className="lg:col-span-2"><SectionTitle>Skill proficiency vs requirement</SectionTitle>
              <div className="h-72"><ResponsiveContainer><BarChart data={chart} layout="vertical" margin={{ left: 30 }}><CartesianGrid stroke="rgba(255,255,255,0.06)" /><XAxis type="number" domain={[0, 3]} ticks={[0, 1, 2, 3]} tickFormatter={(v) => LV[v]} /><YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} /><Tooltip {...ChartTip} formatter={(v) => LV[Number(v)]} /><Legend /><RBar dataKey="Your level" fill="#3b82f6" radius={3} /><RBar dataKey="Required level" fill="#8b5cf6" radius={3} /></BarChart></ResponsiveContainer></div></Card>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Card><SectionTitle>Existing skills</SectionTitle><div className="flex flex-wrap gap-1.5">{g.gap.strong.map((s) => <Badge key={s.name} tone="green">{s.name} · {LV[s.have]}</Badge>)}{!g.gap.strong.length && <span className="text-xs text-slate-500">None yet</span>}</div></Card>
            <Card><SectionTitle>Weak skills</SectionTitle><div className="flex flex-wrap gap-1.5">{g.gap.weak.map((s) => <Badge key={s.name} tone="amber">{s.name} · {LV[s.have]} → {LV[s.need]}</Badge>)}{!g.gap.weak.length && <span className="text-xs text-slate-500">None</span>}</div></Card>
            <Card><SectionTitle>Missing skills</SectionTitle><Chips items={g.gap.missing.map((s) => s.name)} tone="red" /></Card>
            <Card><SectionTitle>High-priority skills</SectionTitle><ol className="space-y-1.5 text-sm text-slate-300">{g.gap.priority.map((s, i) => <li key={s.name}>{i + 1}. {s.name} <Badge tone={s.status === "missing" ? "red" : "amber"}>{s.status}</Badge></li>)}{!g.gap.priority.length && <li className="text-slate-500">No gaps 🎉</li>}</ol></Card>
            <Card><SectionTitle>Emerging skills to consider</SectionTitle><Chips items={g.gap.emerging} tone="cyan" /></Card>
            <Card><SectionTitle>Relevant certifications</SectionTitle><ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">{g.certifications.map((c) => <li key={c}>{c}</li>)}</ul></Card>
            <Card className="md:col-span-2"><SectionTitle>Recommended projects</SectionTitle><ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-300">{g.recommendedProjects.map((c) => <li key={c}>{c}</li>)}</ul></Card>
            <Card><SectionTitle>Learning resources</SectionTitle><ul className="space-y-2 text-sm">{g.resources.slice(0, 5).map((r) => <li key={r.skill}><span className="text-slate-400">{r.skill}: </span><a href={r.url} target="_blank" rel="noreferrer" className="text-blue-300 hover:underline">{r.title}</a></li>)}</ul></Card>
          </div>
          <div className="mt-4 flex gap-2"><Link href={`/roadmap?company=${t.company}&role=${encodeURIComponent(t.role)}`}><Btn>Build roadmap for these gaps</Btn></Link><Link href={`/simulator?company=${t.company}&role=${encodeURIComponent(t.role)}`}><Btn variant="outline">Simulate improvements</Btn></Link></div>
        </>
      )}
      <Card className="mt-6">
        <SectionTitle hint="Manual entries override resume-detected levels">Add or update a skill</SectionTitle>
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_12rem_auto]">
          <Field label="Skill"><select className={inputCls} value={newSkill} onChange={(e) => setNewSkill(e.target.value)}>{SKILLS.map((s) => <option key={s.name}>{s.name}</option>)}</select></Field>
          <Field label="Proficiency"><select className={inputCls} value={newLevel} onChange={(e) => setNewLevel(Number(e.target.value))}>{LV.map((l, i) => <option key={l} value={i}>{l}{i === 0 ? " (remove)" : ""}</option>)}</select></Field>
          <Btn onClick={() => saveSkill(newSkill, newLevel)}>Save skill</Btn>
        </div>
        {manual.length ? <div className="mt-4 flex flex-wrap gap-1.5">{manual.filter((s) => s.level > 0).map((s) => <button key={s.name} onClick={() => saveSkill(s.name, 0)} title="Click to remove" className="group"><Badge tone="violet">{s.name} · {LV[s.level]} ✕</Badge></button>)}</div> : <div className="mt-4"><Empty title="No manual skills yet" /></div>}
      </Card>
    </div>
  );
}
