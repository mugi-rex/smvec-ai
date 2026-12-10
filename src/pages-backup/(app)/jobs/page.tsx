"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Bookmark, ExternalLink, Plus, Send } from "lucide-react";
import { api, useApi } from "@/lib/client";
import { Badge, Btn, Card, Empty, ErrorBox, Field, inputCls, Notice, PageHeader, SampleBadge, Spinner, Tabs } from "@/components/ui";

type Job = { id?: number; externalId?: string | null; title: string; company: string; location: string; mode: string; type: string; skills: string[]; salary: string | null; deadline: string | null; url: string; source: string; isSample?: boolean };
type App = { id: number; status: string; job: Job & { id: number } };

export default function JobsPage() {
  const jobs = useApi<{ jobs: (Job & { id: number })[] }>("/api/jobs");
  const [live, setLive] = useState<{ jobs: Job[]; error?: string; source: string } | null>(null);
  const [liveBusy, setLiveBusy] = useState(false);
  const apps = useApi<{ applications: App[] }>("/api/applications");
  const [tab, setTab] = useState<"sample" | "live" | "add">("sample");
  const [f, setF] = useState({ q: "", type: "All", mode: "All", loc: "", skill: "" });
  const [msg, setMsg] = useState<string | null>(null);
  const [manual, setManual] = useState({ title: "", company: "", url: "", location: "", type: "fresher", mode: "onsite" });
  const [err, setErr] = useState<string | null>(null);

  async function loadLive() {
    setLiveBusy(true);
    try { setLive(await api(`/api/jobs/live?q=${encodeURIComponent(f.q)}`)); } catch (e) { setLive({ jobs: [], error: (e as Error).message, source: "" }); } finally { setLiveBusy(false); }
  }
  function statusOf(j: Job) {
    return apps.data?.applications.find((a) => (j.id && a.job.id === j.id) || (j.externalId && a.job.externalId === j.externalId))?.status;
  }
  async function track(j: Job, status: string) {
    try {
      await api("/api/applications", { method: "POST", json: j.id ? { jobId: j.id, status } : { job: { externalId: j.externalId ?? undefined, title: j.title, company: j.company, url: j.url, location: j.location, mode: j.mode, type: j.type, salary: j.salary, skills: j.skills, source: j.source }, status } });
      await apps.reload(); setMsg(`“${j.title}” marked as ${status}. View it in the Application Tracker.`);
    } catch (e) { setMsg((e as Error).message); }
  }
  async function addManual(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    try {
      await api("/api/applications", { method: "POST", json: { job: { ...manual, source: "manual" }, status: "Interested" } });
      setManual({ title: "", company: "", url: "", location: "", type: "fresher", mode: "onsite" }); await apps.reload(); setMsg("Added to your tracker.");
    } catch (e2) { setErr((e2 as Error).message); }
  }

  const filter = (list: Job[]) => list.filter((j) => (f.type === "All" || j.type === f.type) && (f.mode === "All" || j.mode === f.mode) && (!f.loc || j.location.toLowerCase().includes(f.loc.toLowerCase())) && (!f.skill || j.skills.some((s) => s.toLowerCase().includes(f.skill.toLowerCase()))) && (!f.q || `${j.title} ${j.company}`.toLowerCase().includes(f.q.toLowerCase())));
  const sample = useMemo(() => filter(jobs.data?.jobs ?? []), [jobs.data, f]); // eslint-disable-line react-hooks/exhaustive-deps
  const liveList = useMemo(() => filter(live?.jobs ?? []), [live, f]); // eslint-disable-line react-hooks/exhaustive-deps

  const JobCard = ({ j }: { j: Job }) => {
    const s = statusOf(j);
    return (
      <Card hover>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><h3 className="font-semibold text-white">{j.title}</h3><p className="text-sm text-slate-400">{j.company} · {j.location}</p></div>
          <div className="flex flex-wrap gap-1">{j.isSample ? <SampleBadge /> : <Badge tone="green">Live · {j.source}</Badge>}<Badge tone="cyan">{j.mode}</Badge><Badge tone="violet">{j.type}</Badge>{s && <Badge tone="blue">{s}</Badge>}</div>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">{j.skills.map((x) => <Badge key={x} tone="slate">{x}</Badge>)}</div>
        <p className="mt-2 text-xs text-slate-500">Salary: {j.salary ? `${j.salary} (as listed by source)` : "not verified"} · Deadline: {j.deadline ?? "not provided"}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn variant="ghost" onClick={() => track(j, "Saved")}><Bookmark className="h-4 w-4" /> Save</Btn>
          <a href={j.url} target="_blank" rel="noreferrer" onClick={() => track(j, "Applied")}><Btn variant="outline"><ExternalLink className="h-4 w-4" /> {j.isSample ? "Official careers page" : "Apply on source"}</Btn></a>
          <Link href={`/ats?company=${j.company.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}><Btn variant="ghost"><Send className="h-4 w-4" /> Check my fit</Btn></Link>
        </div>
      </Card>
    );
  };

  return (
    <div>
      <PageHeader title="Off-Campus Opportunities" subtitle="Discover jobs and internships beyond campus drives and track every application." actions={<Link href="/tracker"><Btn variant="outline">Application Tracker</Btn></Link>} />
      <div className="mb-4"><Notice tone="amber">Entries labelled <b>SAMPLE</b> are demonstration listings, not verified vacancies — salary and deadlines are intentionally blank. <b>Live</b> listings come from a public job API (remote roles) and are not vetted by SMVEC; check fresher eligibility on the official posting.</Notice></div>
      {msg && <div className="mb-4"><Notice>{msg}</Notice></div>}
      <Card className="mb-5">
        <div className="grid gap-3 md:grid-cols-5">
          <Field label="Company / role"><input className={inputCls} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Search…" /></Field>
          <Field label="Type"><select className={inputCls} value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option>All</option><option value="fresher">Fresher</option><option value="internship">Internship</option><option value="graduate-trainee">Graduate trainee</option><option value="experienced">Experienced</option></select></Field>
          <Field label="Work mode"><select className={inputCls} value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })}><option>All</option><option value="remote">Remote</option><option value="onsite">On-site</option><option value="hybrid">Hybrid</option></select></Field>
          <Field label="Location"><input className={inputCls} value={f.loc} onChange={(e) => setF({ ...f, loc: e.target.value })} placeholder="e.g. Chennai" /></Field>
          <Field label="Required skill"><input className={inputCls} value={f.skill} onChange={(e) => setF({ ...f, skill: e.target.value })} placeholder="e.g. Python" /></Field>
        </div>
      </Card>
      <Tabs items={[{ id: "sample", label: `Sample listings (${sample.length})` }, { id: "live", label: "Live remote jobs" }, { id: "add", label: "Add your own" }]} value={tab} onChange={(t) => { setTab(t); if (t === "live" && !live) loadLive(); }} />
      {tab === "sample" && (jobs.loading ? <Spinner /> : sample.length ? <div className="grid gap-4 lg:grid-cols-2">{sample.map((j) => <JobCard key={j.id} j={j} />)}</div> : <Empty title="No listings match your filters" />)}
      {tab === "live" && (
        <div>
          <div className="mb-3 flex items-center gap-3"><Btn onClick={loadLive} loading={liveBusy}>Refresh live jobs{f.q ? ` for “${f.q}”` : ""}</Btn><span className="text-xs text-slate-500">Source: Remotive public API</span></div>
          {liveBusy ? <Spinner /> : live?.error ? <ErrorBox>{live.error}</ErrorBox> : liveList.length ? <div className="grid gap-4 lg:grid-cols-2">{liveList.map((j) => <JobCard key={j.externalId} j={j} />)}</div> : <Empty title="No live jobs to show" hint="Try another search term or clear filters." />}
        </div>
      )}
      {tab === "add" && (
        <Card>
          <form onSubmit={addManual} className="grid gap-3 md:grid-cols-3">
            <Field label="Job title"><input required className={inputCls} value={manual.title} onChange={(e) => setManual({ ...manual, title: e.target.value })} /></Field>
            <Field label="Company"><input required className={inputCls} value={manual.company} onChange={(e) => setManual({ ...manual, company: e.target.value })} /></Field>
            <Field label="Application link"><input required type="url" className={inputCls} placeholder="https://…" value={manual.url} onChange={(e) => setManual({ ...manual, url: e.target.value })} /></Field>
            <Field label="Location"><input className={inputCls} value={manual.location} onChange={(e) => setManual({ ...manual, location: e.target.value })} /></Field>
            <Field label="Type"><select className={inputCls} value={manual.type} onChange={(e) => setManual({ ...manual, type: e.target.value })}><option value="fresher">Fresher</option><option value="internship">Internship</option><option value="graduate-trainee">Graduate trainee</option></select></Field>
            <Field label="Mode"><select className={inputCls} value={manual.mode} onChange={(e) => setManual({ ...manual, mode: e.target.value })}><option value="onsite">On-site</option><option value="remote">Remote</option><option value="hybrid">Hybrid</option></select></Field>
            {err && <div className="md:col-span-3"><ErrorBox>{err}</ErrorBox></div>}
            <div className="md:col-span-3"><Btn type="submit"><Plus className="h-4 w-4" /> Add to tracker</Btn></div>
          </form>
        </Card>
      )}
    </div>
  );
}
