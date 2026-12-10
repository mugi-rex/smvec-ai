"use client";
import { useEffect, useState } from "react";
import { CartesianGrid, Line, LineChart, PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Mic, Video } from "lucide-react";
import { api, useApi } from "@/lib/client";
import { CATEGORIES } from "@/lib/interview";
import { TargetPicker, useTarget } from "@/components/TargetPicker";
import { Badge, Btn, Card, ChartTip, Empty, ErrorBox, Field, inputCls, Notice, PageHeader, ScoreRing, SectionTitle, Spinner } from "@/components/ui";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Q = { id: string; category: string; type: string; text: string };
type Ev = { scores: Record<string, number>; overall: number; feedback: string[] };

export default function InterviewPage() {
  const t = useTarget();
  const hist = useApi<{ history: { id: number; companySlug: string | null; role: string; category: string; difficulty: string; status: string; createdAt: string; overall: number | null }[] }>("/api/interview");
  const [cat, setCat] = useState<string>("Company-specific");
  const [diff, setDiff] = useState("Medium");
  const [count, setCount] = useState(5);
  const [jd, setJd] = useState("");
  const [session, setSession] = useState<{ id: number; questions: Q[]; label: string } | null>(null);
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [ev, setEv] = useState<Ev | null>(null);
  const [report, setReport] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { // eslint-disable-next-line react-hooks/set-state-in-effect
    setJd(sessionStorage.getItem("smvec_jd") ?? ""); }, []);

  async function start() {
    setBusy(true); setErr(null); setReport(null);
    try {
      const r = await api<{ id: number; questions: Q[]; label: string }>("/api/interview", { method: "POST", json: { companySlug: t.company || null, role: t.role, category: cat, difficulty: diff, count, jd: jd || undefined } });
      setSession(r); setIdx(0); setAnswer(""); setEv(null);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  async function submit() {
    if (!session) return;
    setBusy(true); setErr(null);
    try {
      const r = await api<{ evaluation: Ev }>("/api/interview", { method: "PUT", json: { id: session.id, questionId: session.questions[idx].id, answer } });
      setEv(r.evaluation);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  async function finish() {
    if (!session) return;
    setBusy(true); setErr(null);
    try {
      const r = await api<{ report: any }>("/api/interview", { method: "PATCH", json: { id: session.id } });
      setReport(r.report); setSession(null); hist.reload();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  async function openOld(id: number) {
    const r = await api<{ result: { report: any } | null }>(`/api/interview?id=${id}`);
    if (r.result) { setReport(r.result.report); setSession(null); window.scrollTo({ top: 0, behavior: "smooth" }); }
  }
  function next() { setIdx((i) => i + 1); setAnswer(""); setEv(null); }

  if (t.loading) return <Spinner />;
  const q = session?.questions[idx];
  const last = session ? idx === session.questions.length - 1 : false;
  const history = hist.data?.history ?? [];
  const completed = history.filter((h) => h.overall !== null).reverse();

  return (
    <div>
      <PageHeader title="AI Mock Interview" subtitle="Typed interview practice tailored to a company, role, difficulty and your resume." />
      {session && q ? (
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2"><Badge tone="blue">{q.category}</Badge><Badge tone="slate">Question {idx + 1} of {session.questions.length}</Badge></div>
            <Btn variant="ghost" onClick={finish} loading={busy}>End & get report</Btn>
          </div>
          <h2 className="text-lg font-semibold text-white">{q.text}</h2>
          <p className="mt-1 text-[11px] text-slate-500">{session.label}</p>
          <textarea className={`${inputCls} mt-4`} rows={q.type === "coding" ? 10 : 6} placeholder={q.type === "coding" ? "Describe your approach, write code/pseudocode, and state time & space complexity…" : q.type === "aptitude" ? "Show your working and final answer…" : "Type your answer as you would say it in an interview…"} value={answer} onChange={(e) => setAnswer(e.target.value)} disabled={!!ev} />
          {err && <div className="mt-3"><ErrorBox>{err}</ErrorBox></div>}
          {!ev ? <div className="mt-3"><Btn onClick={submit} loading={busy} disabled={answer.trim().length < 2}>Submit answer</Btn></div> : (
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-4 rounded-xl bg-white/5 p-4"><ScoreRing value={ev.overall} size={80} /><div><p className="text-sm font-medium text-white">Instant feedback</p><ul className="mt-1 list-disc pl-5 text-sm text-slate-300">{ev.feedback.map((f) => <li key={f}>{f}</li>)}</ul></div></div>
              {last ? <Btn onClick={finish} loading={busy}>Finish & view report</Btn> : <Btn onClick={next}>Next question</Btn>}
            </div>
          )}
        </Card>
      ) : (
        <>
          {report && <Report r={report} />}
          <Card className="mb-6">
            <SectionTitle>Start a practice session</SectionTitle>
            <div className="grid gap-4 md:grid-cols-3">
              <TargetPicker t={t} />
              <Field label="Interview category"><select className={inputCls} value={cat} onChange={(e) => setCat(e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Difficulty"><select className={inputCls} value={diff} onChange={(e) => setDiff(e.target.value)}><option>Easy</option><option>Medium</option><option>Hard</option></select></Field>
              <Field label="Number of questions"><select className={inputCls} value={count} onChange={(e) => setCount(Number(e.target.value))}>{[3, 5, 7, 10].map((n) => <option key={n}>{n}</option>)}</select></Field>
              <div className="md:col-span-3"><Field label="Job description (optional — used for company-specific questions)"><textarea className={inputCls} rows={2} value={jd} onChange={(e) => setJd(e.target.value)} /></Field></div>
            </div>
            {err && <div className="mt-3"><ErrorBox>{err}</ErrorBox></div>}
            <div className="mt-4"><Btn onClick={start} loading={busy}>Start interview</Btn></div>
            <p className="mt-3 text-xs text-slate-500">All questions are AI-generated practice questions — not actual or leaked company questions.</p>
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card><SectionTitle>Progress tracking</SectionTitle>{completed.length > 1 ? <div className="h-52"><ResponsiveContainer><LineChart data={completed.map((h, i) => ({ n: `#${i + 1}`, score: h.overall }))}><CartesianGrid stroke="rgba(255,255,255,0.06)" /><XAxis dataKey="n" /><YAxis domain={[0, 100]} /><Tooltip {...ChartTip} /><Line dataKey="score" stroke="#22d3ee" strokeWidth={2} /></LineChart></ResponsiveContainer></div> : <Empty title="Complete two sessions to see your trend" />}</Card>
            <Card><SectionTitle>Interview history</SectionTitle>{history.length ? <ul className="max-h-52 space-y-2 overflow-y-auto">{history.map((h) => <li key={h.id}><button disabled={h.overall === null} onClick={() => openOld(h.id)} className="flex w-full items-center justify-between rounded-lg bg-white/5 p-2.5 text-left text-sm hover:bg-white/10 disabled:opacity-60"><span className="text-slate-300">{h.role} · {h.category} · {h.difficulty}</span>{h.overall !== null ? <Badge tone={h.overall >= 70 ? "green" : "blue"}>{h.overall}</Badge> : <Badge tone="amber">Unfinished</Badge>}</button></li>)}</ul> : <Empty title="No sessions yet" />}</Card>
          </div>
          <Card className="mt-6"><SectionTitle>Voice & video interviews (architecture ready)</SectionTitle>
            <div className="flex gap-3 text-sm text-slate-400"><Mic className="h-5 w-5 shrink-0 text-cyan-300" /><Video className="h-5 w-5 shrink-0 text-violet-300" /><p>Sessions use a transport-agnostic pipeline: question generation → answer capture → evaluation → report. Voice and video are not enabled yet; they can plug in by capturing audio with the browser MediaRecorder / Web Speech API, transcribing server-side, and sending the transcript to the same evaluation endpoint.</p></div></Card>
        </>
      )}
    </div>
  );
}

function Report({ r }: { r: any }) {
  const data = Object.keys(r.dimensions).map((k) => ({ dim: r.labels[k], score: r.dimensions[k] }));
  return (
    <div className="mb-6 space-y-4">
      <h2 className="text-xl font-semibold text-white">Performance report</h2>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="flex flex-col items-center justify-center"><ScoreRing value={r.overall} size={140} label="Overall (practice estimate)" sub="/ 100" />{r.unanswered > 0 && <p className="mt-2 text-xs text-amber-300">{r.unanswered} question(s) unanswered</p>}</Card>
        <Card className="lg:col-span-2"><div className="h-64"><ResponsiveContainer><RadarChart data={data}><PolarGrid stroke="rgba(255,255,255,0.12)" /><PolarAngleAxis dataKey="dim" tick={{ fontSize: 11, fill: "#94a3b8" }} /><Tooltip {...ChartTip} /><Radar dataKey="score" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.35} /></RadarChart></ResponsiveContainer></div></Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card><SectionTitle>Areas of improvement</SectionTitle>{r.areas.length ? <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">{r.areas.map((a: string) => <li key={a}>{a}</li>)}</ul> : <p className="text-sm text-emerald-300">No dimension below 60 — great work!</p>}{r.missedConcepts.length > 0 && <><p className="mt-3 text-xs text-slate-500">Concepts to revisit</p><div className="mt-1 flex flex-wrap gap-1">{r.missedConcepts.map((m: string) => <Badge key={m} tone="amber">{m}</Badge>)}</div></>}</Card>
        <Card><SectionTitle>Recommended practice questions</SectionTitle><ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-300">{r.practiceQuestions.map((p: string) => <li key={p}>{p}</li>)}</ul></Card>
      </div>
      {r.aiSummary && <Card><SectionTitle>AI coach summary</SectionTitle><p className="whitespace-pre-wrap text-sm text-slate-300">{r.aiSummary}</p></Card>}
      <Card><SectionTitle>Question-by-question</SectionTitle><div className="space-y-3">{r.perQuestion.map((p: any) => <div key={p.id} className="rounded-lg bg-white/5 p-3"><div className="flex items-start justify-between gap-2"><p className="text-sm text-white">{p.text}</p>{p.overall !== undefined ? <Badge tone={p.overall >= 70 ? "green" : "blue"}>{p.overall}</Badge> : <Badge tone="slate">skipped</Badge>}</div>{p.feedback && <ul className="mt-1 list-disc pl-5 text-xs text-slate-400">{p.feedback.map((f: string) => <li key={f}>{f}</li>)}</ul>}</div>)}</div></Card>
      <Notice tone="amber">{r.note}</Notice>
    </div>
  );
}
