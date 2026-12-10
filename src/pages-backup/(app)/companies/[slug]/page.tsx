"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ExternalLink, Star } from "lucide-react";
import { api, useApi } from "@/lib/client";
import type { CompanyRow } from "@/components/TargetPicker";
import { Badge, Bar, Btn, Card, Chips, Empty, ErrorBox, Field, inputCls, Notice, PageHeader, Provenance, SampleBadge, SectionTitle, Spinner, Tabs } from "@/components/ui";

type Job = { id: number; title: string; location: string; mode: string; type: string; url: string; isSample: boolean; source: string };

export default function CompanyPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data, loading, error } = useApi<{ company: CompanyRow; jobs: Job[]; jds: { id: number; role: string; description: string; source: string }[] }>(`/api/companies/${slug}`);
  const [tab, setTab] = useState<"overview" | "roles" | "process" | "prep" | "jobs">("overview");
  const [role, setRole] = useState<string | null>(null);
  const [hiring, setHiring] = useState("Fresher");
  const [year, setYear] = useState(String(new Date().getFullYear() + 1));
  const [jd, setJd] = useState("");
  const [url, setUrl] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  if (loading) return <Spinner />;
  if (error || !data) return <ErrorBox>{error ?? "Not found"}</ErrorBox>;
  const c = data.company;
  const p = c.profile;
  const cur = p.roles.find((r) => r.name === (role ?? p.roles[0]?.name)) ?? p.roles[0];
  const qs = `company=${c.slug}&role=${encodeURIComponent(cur?.name ?? "")}`;

  async function setTarget() {
    await api("/api/profile", { method: "PUT", json: { targetCompanySlug: c.slug, targetRole: cur?.name } });
    setMsg(`${c.name} · ${cur?.name} is now your target.`);
  }

  return (
    <div>
      <PageHeader title={c.name} subtitle={`${c.industry}${c.isCustom ? " · user-added, unverified" : ""}`} actions={<>
        {c.careersUrl && <a href={c.careersUrl} target="_blank" rel="noreferrer"><Btn variant="outline"><ExternalLink className="h-4 w-4" /> Official careers site</Btn></a>}
        <Btn onClick={setTarget}><Star className="h-4 w-4" /> Set as my target</Btn>
      </>} />
      {msg && <div className="mb-4"><Notice>{msg}</Notice></div>}

      <Card className="mb-5">
        <div className="grid gap-4 md:grid-cols-4">
          <Field label="Job role"><select className={inputCls} value={cur?.name} onChange={(e) => setRole(e.target.value)}>{p.roles.map((r) => <option key={r.name}>{r.name}</option>)}</select></Field>
          <Field label="Recruitment type"><select className={inputCls} value={hiring} onChange={(e) => setHiring(e.target.value)}><option>Fresher</option><option>Experienced</option></select></Field>
          <Field label="Target recruitment year"><select className={inputCls} value={year} onChange={(e) => setYear(e.target.value)}>{Array.from({ length: 5 }, (_, i) => new Date().getFullYear() + i).map((y) => <option key={y}>{y}</option>)}</select></Field>
          <Field label="Careers / job URL (optional)"><input className={inputCls} placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} /></Field>
          <div className="md:col-span-4"><Field label="Paste a job description (optional) — used by ATS analysis, roadmap and interview practice"><textarea className={inputCls} rows={3} value={jd} onChange={(e) => setJd(e.target.value)} /></Field></div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <ActionLink href={`/ats?${qs}&type=${hiring}&year=${year}`} jd={jd} url={url} label="Analyze my resume for this role" primary />
          <ActionLink href={`/roadmap?${qs}`} jd={jd} label="Build preparation roadmap" />
          <ActionLink href={`/skills?${qs}`} jd={jd} label="Skill gap" />
          <ActionLink href={`/interview?${qs}`} jd={jd} label="Practice interview" />
          <ActionLink href={`/simulator?${qs}`} label="What-if simulator" />
        </div>
      </Card>

      <Tabs items={[{ id: "overview", label: "Overview" }, { id: "roles", label: "Roles & skills" }, { id: "process", label: "Recruitment process" }, { id: "prep", label: "Interview prep" }, { id: "jobs", label: "Opportunities" }]} value={tab} onChange={setTab} />

      {tab === "overview" && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="md:col-span-2"><div className="mb-2 flex items-center justify-between"><SectionTitle>Company overview</SectionTitle><Provenance kind="historical" /></div><p className="text-sm text-slate-300">{c.overview}</p><div className="mt-3"><Chips items={c.domains} tone="cyan" /></div></Card>
          <Card><div className="mb-2 flex items-center justify-between"><SectionTitle>Fresher opportunities</SectionTitle><Provenance kind="ai" /></div><p className="text-sm text-slate-300">{p.fresher}</p></Card>
          <Card><div className="mb-2 flex items-center justify-between"><SectionTitle>Internship opportunities</SectionTitle><Provenance kind="ai" /></div><p className="text-sm text-slate-300">{p.internships}</p></Card>
          <Card><div className="mb-2 flex items-center justify-between"><SectionTitle>Eligibility requirements</SectionTitle><Provenance kind="ai" /></div><ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">{p.eligibility.map((e) => <li key={e}>{e}</li>)}</ul></Card>
          <Card><div className="mb-2 flex items-center justify-between"><SectionTitle>Preferred qualifications</SectionTitle><Provenance kind="ai" /></div><ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">{p.qualifications.map((e) => <li key={e}>{e}</li>)}</ul></Card>
          <Card className="md:col-span-2"><div className="mb-2 flex items-center justify-between"><SectionTitle>Official careers website</SectionTitle><Provenance kind="verified" /></div>{c.careersUrl ? <a className="text-sm text-blue-300 hover:underline" href={c.careersUrl} target="_blank" rel="noreferrer">{c.careersUrl}</a> : <p className="text-sm text-slate-500">No careers URL provided.</p>}<p className="mt-2 text-xs text-slate-500">{p.hiringNotes}</p></Card>
          <div className="md:col-span-2"><Notice tone="amber"><b>How to read this page:</b> only the careers link is a source link. Recruitment patterns reflect generally reported, historical practices and may change; skills, eligibility and preparation topics are <b>AI-generated suggestions</b> from role templates. Always verify on the official website.</Notice></div>
        </div>
      )}

      {tab === "roles" && cur && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="md:col-span-2">
            <div className="mb-3 flex items-center justify-between"><SectionTitle>Required technical skills — {cur.name}</SectionTitle><Provenance kind="ai" /></div>
            <div className="grid gap-3 sm:grid-cols-2">{cur.skills.map((s) => <Bar key={s.name} label={s.name} value={(s.w / 3) * 100} right={s.w >= 3 ? "High" : s.w === 2 ? "Medium" : "Basic"} />)}</div>
          </Card>
          <Card><SectionTitle>Role keywords</SectionTitle><Chips items={cur.keywords} tone="violet" /><div className="mt-4"><SectionTitle>Programming languages</SectionTitle><Chips items={p.programming} tone="cyan" /></div></Card>
          <Card className="md:col-span-3"><SectionTitle>All available roles</SectionTitle><div className="flex flex-wrap gap-2">{p.roles.map((r) => <button key={r.name} onClick={() => setRole(r.name)} className={`rounded-full border px-3 py-1 text-sm ${r.name === cur.name ? "border-blue-400/60 bg-blue-500/20 text-white" : "border-white/10 text-slate-400"}`}>{r.name}</button>)}</div></Card>
        </div>
      )}

      {tab === "process" && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card><div className="mb-3 flex items-center justify-between"><SectionTitle>Recruitment stages</SectionTitle><Provenance kind="historical" /></div><ol className="space-y-2">{p.process.map((s, i) => <li key={s} className="flex gap-3 text-sm text-slate-300"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-500/20 text-xs text-blue-300">{i + 1}</span>{s}</li>)}</ol></Card>
          <Card><div className="mb-3 flex items-center justify-between"><SectionTitle>Assessment stages</SectionTitle><Provenance kind="historical" /></div><ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-300">{p.assessment.map((s) => <li key={s}>{s}</li>)}</ul></Card>
          <div className="md:col-span-2"><Notice tone="amber">Stages are general patterns that may differ by role, campus and year. These are not official statements from {c.name}.</Notice></div>
        </div>
      )}

      {tab === "prep" && (
        <Card><div className="mb-3 flex items-center justify-between"><SectionTitle>Interview preparation topics</SectionTitle><Provenance kind="ai" /></div><ul className="grid gap-2 sm:grid-cols-2">{p.topics.map((t) => <li key={t} className="rounded-lg bg-white/5 p-3 text-sm text-slate-300">{t}</li>)}</ul>
          <div className="mt-4 flex gap-2"><Link href={`/interview?${qs}`}><Btn>Practice questions</Btn></Link><Link href={`/roadmap?${qs}`}><Btn variant="outline">Preparation roadmap</Btn></Link></div>
          <p className="mt-3 text-xs text-slate-500">Practice questions are AI-generated for preparation — they are not actual or leaked company questions.</p></Card>
      )}

      {tab === "jobs" && (
        <div className="space-y-3">
          <Notice tone="amber">No verified live vacancy feed is connected for this company. Listings below (if any) are <b>sample demonstrations</b>. Check the official careers page for real openings.</Notice>
          {data.jobs.length ? data.jobs.map((j) => <Card key={j.id} className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-white">{j.title}</p><p className="text-xs text-slate-500">{j.location} · {j.mode} · {j.type}</p></div><div className="flex items-center gap-2">{j.isSample && <SampleBadge />}<a href={j.url} target="_blank" rel="noreferrer"><Btn variant="outline">Official careers page</Btn></a></div></Card>) : <Empty title="No listings stored for this company" hint="Use the official careers site or Off-Campus Opportunities for live remote jobs." />}
          {data.jds.length > 0 && <Card><SectionTitle>Job descriptions saved by students (unverified)</SectionTitle>{data.jds.map((j) => <div key={j.id} className="mb-2 rounded-lg bg-white/5 p-3"><Badge tone="slate">{j.role}</Badge><p className="mt-1 line-clamp-3 text-xs text-slate-400">{j.description}</p></div>)}</Card>}
        </div>
      )}
    </div>
  );
}

function ActionLink({ href, jd, url, label, primary }: { href: string; jd?: string; url?: string; label: string; primary?: boolean }) {
  function go() {
    if (jd) sessionStorage.setItem("smvec_jd", jd);
    else sessionStorage.removeItem("smvec_jd");
    if (url) sessionStorage.setItem("smvec_url", url);
    else sessionStorage.removeItem("smvec_url");
  }
  return <Link href={href} onClick={go}><Btn variant={primary ? "primary" : "outline"}>{label}</Btn></Link>;
}
