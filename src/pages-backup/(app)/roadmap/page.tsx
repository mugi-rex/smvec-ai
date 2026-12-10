"use client";
import { useEffect, useState } from "react";
import { CalendarClock, Flame, Sparkles, Trophy } from "lucide-react";
import { api, useApi } from "@/lib/client";
import type { RoadmapData } from "@/lib/roadmap";
import { TargetPicker, useTarget } from "@/components/TargetPicker";
import { Badge, Btn, Card, Chips, Empty, ErrorBox, Field, inputCls, Notice, PageHeader, ScoreRing, SectionTitle, Spinner, Stat } from "@/components/ui";

type MS = { id: number; phase: number; week: number; title: string; category: string; done: boolean };
type R = { roadmap: { id: number; title: string; role: string; data: RoadmapData; createdAt: string } | null; milestones?: MS[]; stats?: { total: number; done: number; percent: number; streak: number; doneThisWeek: number; next: MS | null } };

export default function RoadmapPage() {
  const t = useTarget();
  const { data, loading, setData } = useApi<R>("/api/roadmap");
  const [jd, setJd] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { // eslint-disable-next-line react-hooks/set-state-in-effect
    setJd(sessionStorage.getItem("smvec_jd") ?? ""); }, []);

  async function generate() {
    if (data?.roadmap && !confirm("This replaces your current roadmap and its progress. Continue?")) return;
    setBusy(true); setErr(null);
    try { setData(await api<R>("/api/roadmap", { method: "POST", json: { companySlug: t.company || null, role: t.role, jd: jd || undefined } })); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  async function toggle(m: MS) {
    setData(await api<R>("/api/roadmap", { method: "PATCH", json: { milestoneId: m.id, done: !m.done } }));
  }

  if (loading || t.loading) return <Spinner />;
  const rm = data?.roadmap;
  const ms = data?.milestones ?? [];
  const st = data?.stats;

  return (
    <div>
      <PageHeader title="Personalized Career Roadmap" subtitle="A week-by-week plan adapted to your target company, job role, job description and current skills." />
      <Card className="mb-6">
        <div className="grid gap-4 md:grid-cols-3"><TargetPicker t={t} /><div className="flex items-end"><Btn onClick={generate} loading={busy}><Sparkles className="h-4 w-4" />{rm ? "Regenerate roadmap" : "Generate roadmap"}</Btn></div>
          <div className="md:col-span-3"><Field label="Job description (optional) — makes the plan JD-specific"><textarea className={inputCls} rows={2} value={jd} onChange={(e) => setJd(e.target.value)} /></Field></div></div>
        {err && <div className="mt-3"><ErrorBox>{err}</ErrorBox></div>}
      </Card>

      {!rm ? <Empty title="No roadmap yet" hint="Pick a company and role above, then generate your plan. Upload a resume first for a more personalised result." /> : (
        <>
          <div className="mb-4 grid gap-4 lg:grid-cols-4">
            <Card className="flex items-center justify-center"><ScoreRing value={st?.percent ?? 0} size={120} label="Roadmap progress" sub="%" /></Card>
            <Stat label="Completed milestones" value={`${st?.done}/${st?.total}`} icon={<Trophy className="h-4 w-4" />} sub={`${(st?.total ?? 0) - (st?.done ?? 0)} pending`} />
            <Stat label="Learning streak" value={`${st?.streak ?? 0} day${st?.streak === 1 ? "" : "s"}`} icon={<Flame className="h-4 w-4" />} sub={`${st?.doneThisWeek ?? 0} achievements this week`} />
            <Stat label="Estimated timeline" value={`${rm.data.totalWeeks} weeks`} icon={<CalendarClock className="h-4 w-4" />} sub="at ~6–8 hours/week" />
          </div>
          <Card className="mb-4">
            <p className="text-lg font-semibold text-white">{rm.title}</p>
            <p className="mt-1 text-sm text-slate-400">{rm.data.summary}</p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div><p className="mb-1 text-xs text-slate-500">Programming languages</p><Chips items={rm.data.languages} tone="cyan" /></div>
              <div><p className="mb-1 text-xs text-slate-500">Technical subjects</p><Chips items={rm.data.technicalSubjects} tone="blue" /></div>
              <div><p className="mb-1 text-xs text-slate-500">Adapted to — missing skills</p><Chips items={rm.data.adaptedTo.missing} tone="red" /></div>
              <div><p className="mb-1 text-xs text-slate-500">Adapted to — weak skills</p><Chips items={rm.data.adaptedTo.weak} tone="amber" /></div>
            </div>
            {st?.next && <div className="mt-4 rounded-lg border border-cyan-400/20 bg-cyan-400/5 p-3 text-sm text-cyan-100"><b>Recommended next action (Week {st.next.week}):</b> {st.next.title}</div>}
          </Card>
          <div className="space-y-4">
            {rm.data.phases.map((ph, pi) => {
              const items = ms.filter((m) => m.phase === pi);
              const done = items.filter((m) => m.done).length;
              const weeks = Array.from(new Set(items.map((i) => i.week))).sort((a, b) => a - b);
              return (
                <Card key={pi}>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold text-white">{ph.title}</h3><p className="text-xs text-slate-500">{ph.weeks} · {ph.goal}</p></div><Badge tone={done === items.length && items.length ? "green" : "blue"}>{done}/{items.length} done</Badge></div>
                  <div className="space-y-3">
                    {weeks.map((w) => (
                      <div key={w}><p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Week {w} goal</p>
                        <ul className="space-y-1.5">{items.filter((i) => i.week === w).map((m) => (
                          <li key={m.id}><label className={`flex cursor-pointer items-start gap-3 rounded-lg p-2.5 transition hover:bg-white/5 ${m.done ? "bg-emerald-500/5" : "bg-white/[0.03]"}`}>
                            <input type="checkbox" checked={m.done} onChange={() => toggle(m)} className="mt-1 h-4 w-4 accent-blue-500" />
                            <span className={`flex-1 text-sm ${m.done ? "text-slate-500 line-through" : "text-slate-200"}`}>{m.title}</span><Badge tone="slate">{m.category}</Badge></label></li>))}</ul></div>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>
          <div className="mt-4"><Notice>Roadmaps are AI-generated suggestions from role templates, your skills and the job description. Adjust to your timeline; estimates assume steady weekly effort.</Notice></div>
        </>
      )}
      <SectionTitle>{""}</SectionTitle>
    </div>
  );
}
