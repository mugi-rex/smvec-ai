"use client";
import Link from "next/link";
import { ArrowRight, Briefcase, FileText, Flame, Gauge, Map as MapIcon, MessagesSquare, Target, TrendingUp } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useApi } from "@/lib/client";
import { Badge, Bar, Btn, Card, ChartTip, Empty, ErrorBox, Notice, PageHeader, ScoreRing, SectionTitle, Spinner, Stat } from "@/components/ui";

type D = {
  profile: { departmentCode: string | null; regNo: string | null; cgpa: number | null; graduationYear: number | null; studyYear: number | null };
  user: { name: string; email: string };
  target: { company: { slug: string; name: string } | null; role: string };
  ats: number | null; companyScore: number | null; skillMatch: number; topGaps: { name: string; status: string; w: number }[];
  readiness: number; components: { key: string; weight: number; value: number; available: boolean }[];
  roadmap: { title: string; percent: number; done: number; total: number; next: string | null } | null;
  interviewAvg: number | null; interviewHistory: { overall: number; createdAt: string }[];
  applications: { id: number; status: string; title: string; company: string }[]; appCount: number; saved: number;
  next: { text: string; href: string }[];
  updates: { title: string; summary: string; source: { title: string; url: string } }[]; updatesReviewed: string;
};

export default function StudentDashboard() {
  const { data: d, error, loading } = useApi<D>("/api/dashboard");
  if (loading) return <Spinner />;
  if (error || !d) return <ErrorBox>{error ?? "Could not load dashboard"}</ErrorBox>;
  const p = d.profile;
  return (
    <div>
      <PageHeader title={`Welcome, ${d.user.name.split(" ")[0]}`} subtitle="Your placement-readiness overview. All scores are decision-support estimates, not hiring predictions." actions={<><Link href="/resume"><Btn>Analyze resume</Btn></Link><Link href="/roadmap"><Btn variant="outline">Roadmap</Btn></Link></>} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <SectionTitle hint="Estimate">Placement Readiness Index</SectionTitle>
          <div className="flex items-center gap-5">
            <ScoreRing value={d.readiness} size={128} sub="/ 100" />
            <div className="flex-1 space-y-2">
              {d.components.map((c) => (
                <Bar key={c.key} label={`${c.key} (${c.weight}%)`} value={c.value} right={c.available ? `${c.value}` : "n/a"} />
              ))}
            </div>
          </div>
          <p className="mt-3 text-[11px] text-slate-500">Weighted blend of your ATS score, skill match, roadmap progress, interview practice and application activity. Missing data counts as 0 — complete more steps to raise it.</p>
        </Card>

        <Card className="lg:col-span-2">
          <SectionTitle>Profile & target</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 text-sm">
              <p className="text-white">{d.user.name}</p>
              <p className="text-slate-400">{d.user.email}</p>
              <p className="text-slate-400">Dept: {p.departmentCode ?? "—"} · Reg: {p.regNo ?? "—"} · CGPA: {p.cgpa ?? "—"}</p>
              <p className="text-slate-400">Year {p.studyYear ?? "—"} · Graduating {p.graduationYear ?? "—"}</p>
              <Link href="/profile" className="inline-flex items-center gap-1 text-xs text-blue-300 hover:underline">Edit profile <ArrowRight className="h-3 w-3" /></Link>
            </div>
            <div className="rounded-xl bg-white/5 p-4">
              <p className="text-xs text-slate-400">Target</p>
              {d.target.company ? (
                <>
                  <Link href={`/companies/${d.target.company.slug}`} className="text-lg font-semibold text-white hover:underline">{d.target.company.name}</Link>
                  <p className="text-sm text-slate-300">{d.target.role}</p>
                </>
              ) : (
                <>
                  <p className="text-sm text-slate-300">No target company yet</p>
                  <Link href="/companies"><Btn variant="outline" className="mt-2">Choose a company</Btn></Link>
                </>
              )}
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Resume ATS score (est.)" value={d.ats ?? "—"} sub={d.ats === null ? "Upload a resume" : "General analysis"} icon={<FileText className="h-4 w-4" />} />
        <Stat label="Company ATS score (est.)" value={d.companyScore ?? "—"} sub={d.companyScore === null ? "Run company analysis" : d.target.company?.name} icon={<Gauge className="h-4 w-4" />} />
        <Stat label="Skill match" value={`${d.skillMatch}%`} sub={`for ${d.target.role}`} icon={<Target className="h-4 w-4" />} />
        <Stat label="Mock interview avg" value={d.interviewAvg ?? "—"} sub={d.interviewAvg === null ? "No sessions yet" : `${d.interviewHistory.length} recent sessions`} icon={<MessagesSquare className="h-4 w-4" />} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <SectionTitle>Career roadmap</SectionTitle>
          {d.roadmap ? (
            <>
              <p className="text-sm text-white">{d.roadmap.title}</p>
              <div className="mt-3"><Bar label="Progress" value={d.roadmap.percent} right={`${d.roadmap.done}/${d.roadmap.total} milestones`} /></div>
              {d.roadmap.next && <p className="mt-3 text-xs text-slate-400"><Flame className="mr-1 inline h-3 w-3 text-amber-300" />Next: {d.roadmap.next}</p>}
              <Link href="/roadmap"><Btn variant="outline" className="mt-3">Open roadmap</Btn></Link>
            </>
          ) : <Empty title="No roadmap yet" hint="Generate a personalised plan for your target role." action={<Link href="/roadmap"><Btn><MapIcon className="h-4 w-4" /> Generate</Btn></Link>} />}
        </Card>
        <Card>
          <SectionTitle>Interview performance</SectionTitle>
          {d.interviewHistory.length ? (
            <div className="h-40">
              <ResponsiveContainer>
                <LineChart data={d.interviewHistory.map((h, i) => ({ n: `#${i + 1}`, score: h.overall }))}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="n" /><YAxis domain={[0, 100]} /><Tooltip {...ChartTip} />
                  <Line dataKey="score" stroke="#8b5cf6" strokeWidth={2} dot />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <Empty title="No interviews yet" action={<Link href="/interview"><Btn>Start practice</Btn></Link>} />}
        </Card>
        <Card>
          <SectionTitle>Recommended next actions</SectionTitle>
          <ul className="space-y-2">
            {d.next.map((n) => (
              <li key={n.text}><Link href={n.href} className="flex items-start gap-2 rounded-lg bg-white/5 p-2.5 text-sm text-slate-200 transition hover:bg-white/10"><TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />{n.text}</Link></li>
            ))}
            {!d.next.length && <li className="text-sm text-slate-400">You&apos;re on track — keep practising!</li>}
          </ul>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <SectionTitle hint={`${d.saved} saved`}>Application tracker</SectionTitle>
          {d.applications.length ? (
            <ul className="space-y-2">
              {d.applications.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 rounded-lg bg-white/5 p-2.5 text-sm"><span className="min-w-0 truncate text-slate-200">{a.title} · <span className="text-slate-500">{a.company}</span></span><Badge tone={a.status === "Selected" ? "green" : a.status === "Not Selected" ? "red" : "blue"}>{a.status}</Badge></li>
              ))}
            </ul>
          ) : <Empty title="Nothing tracked yet" action={<Link href="/jobs"><Btn><Briefcase className="h-4 w-4" /> Find opportunities</Btn></Link>} />}
          {d.appCount > 0 && <Link href="/tracker" className="mt-3 inline-block text-xs text-blue-300 hover:underline">Open tracker →</Link>}
        </Card>
        <Card>
          <SectionTitle>Top skill gaps</SectionTitle>
          <div className="space-y-2">
            {d.topGaps.map((g) => <div key={g.name} className="flex items-center justify-between rounded-lg bg-white/5 p-2.5 text-sm"><span className="text-slate-200">{g.name}</span><Badge tone={g.status === "missing" ? "red" : "amber"}>{g.status}</Badge></div>)}
            {!d.topGaps.length && <p className="text-sm text-slate-400">No gaps for this target 🎉</p>}
          </div>
          <Link href="/skills" className="mt-3 inline-block text-xs text-blue-300 hover:underline">Full skill gap analysis →</Link>
        </Card>
        <Card>
          <SectionTitle hint={`Reviewed ${d.updatesReviewed}`}>Industry updates</SectionTitle>
          <ul className="space-y-2">
            {d.updates.slice(0, 3).map((u) => <li key={u.title} className="rounded-lg bg-white/5 p-2.5"><p className="text-sm text-white">{u.title}</p><a href={u.source.url} target="_blank" rel="noreferrer" className="text-[11px] text-blue-300 hover:underline">Source: {u.source.title}</a></li>)}
          </ul>
          <Link href="/radar" className="mt-3 inline-block text-xs text-blue-300 hover:underline">Open Industry Skill Radar →</Link>
        </Card>
      </div>
      <div className="mt-4"><Notice>Readiness and match scores are illustrative estimates to guide preparation. They are not probabilities of being hired.</Notice></div>
    </div>
  );
}
