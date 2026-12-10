"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ScanSearch } from "lucide-react";
import { api, useApi } from "@/lib/client";
import { TargetPicker, useTarget } from "@/components/TargetPicker";
import { DownloadReport, ReportView, type AnyReport } from "@/components/ReportView";
import { Badge, Btn, Card, Empty, ErrorBox, Field, inputCls, Notice, PageHeader, SectionTitle, Spinner } from "@/components/ui";

export default function AtsPage() {
  const t = useTarget();
  const resumes = useApi<{ resumes: { id: number; label: string; report: { overall: number } | null }[] }>("/api/resumes");
  const hist = useApi<{ reports: { id: number; companySlug: string; role: string; overall: number; createdAt: string }[] }>("/api/ats");
  const [resumeId, setResumeId] = useState<number | null>(null);
  const [hiring, setHiring] = useState("Fresher");
  const [year, setYear] = useState(String(new Date().getFullYear() + 1));
  const [jd, setJd] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [report, setReport] = useState<AnyReport | null>(null);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setJd(sessionStorage.getItem("smvec_jd") ?? ""); setUrl(sessionStorage.getItem("smvec_url") ?? "");
    if (sp.get("type")) setHiring(sp.get("type")!);
    if (sp.get("year")) setYear(sp.get("year")!);
  }, []);

  const list = resumes.data?.resumes ?? [];
  const rid = resumeId ?? list[0]?.id ?? null;

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const r = await api<{ report: AnyReport }>("/api/ats", { method: "POST", json: { resumeId: rid ?? undefined, companySlug: t.company || null, role: t.role, jd: jd || undefined, jobUrl: url || undefined, hiringType: hiring, year: Number(year) } });
      setReport(r.report); hist.reload();
    } catch (e2) { setErr((e2 as Error).message); } finally { setBusy(false); }
  }

  if (t.loading || resumes.loading) return <Spinner />;
  return (
    <div>
      <PageHeader title="Company-Specific ATS Analysis" subtitle="Check how your resume fits a particular company and job role. Changing the company, role or job description changes the analysis." />
      {!list.length ? <Empty title="Upload a resume first" hint="The ATS analysis needs a resume to compare against the role requirements." action={<Link href="/resume"><Btn>Go to Resume Analyzer</Btn></Link>} /> : (
        <Card className="mb-6">
          <form onSubmit={run} className="grid gap-4 md:grid-cols-3">
            <Field label="Resume version"><select className={inputCls} value={rid ?? ""} onChange={(e) => setResumeId(Number(e.target.value))}>{list.map((r) => <option key={r.id} value={r.id}>{r.label}{r.report ? ` (ATS ${r.report.overall})` : ""}</option>)}</select></Field>
            <TargetPicker t={t} />
            <Field label="Recruitment type"><select className={inputCls} value={hiring} onChange={(e) => setHiring(e.target.value)}><option>Fresher</option><option>Experienced</option></select></Field>
            <Field label="Target year"><select className={inputCls} value={year} onChange={(e) => setYear(e.target.value)}>{Array.from({ length: 5 }, (_, i) => new Date().getFullYear() + i).map((y) => <option key={y}>{y}</option>)}</select></Field>
            <Field label="Careers / job URL (optional)" hint="We try to read public pages; many sites block this — paste the text if so."><input className={inputCls} placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} /></Field>
            <div className="md:col-span-3"><Field label="Job description (optional, recommended)"><textarea className={inputCls} rows={5} placeholder="Paste the job description here for a JD-specific analysis…" value={jd} onChange={(e) => setJd(e.target.value)} /></Field></div>
            {err && <div className="md:col-span-3"><ErrorBox>{err}</ErrorBox></div>}
            <div className="md:col-span-3"><Btn type="submit" loading={busy}><ScanSearch className="h-4 w-4" /> Generate company-specific report</Btn></div>
          </form>
        </Card>
      )}
      {report && (
        <div className="mb-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-semibold text-white">{report.company ?? "General"} · {report.role}</h2><DownloadReport report={report} name={`smvec-ai-${(report.company ?? "general").toString().replace(/\W+/g, "-")}-${report.role.replace(/\W+/g, "-")}`} /></div>
          <ReportView report={report} />
          <div className="flex flex-wrap gap-2"><Link href={`/roadmap?company=${t.company}&role=${encodeURIComponent(t.role)}`}><Btn>Generate my roadmap</Btn></Link><Link href={`/skills?company=${t.company}&role=${encodeURIComponent(t.role)}`}><Btn variant="outline">Skill gap detail</Btn></Link><Link href={`/interview?company=${t.company}&role=${encodeURIComponent(t.role)}`}><Btn variant="outline">Practice interview</Btn></Link></div>
        </div>
      )}
      {!report && <Notice tone="amber">ATS scores are estimates. Different employers use different screening systems and this tool does not reproduce any company&apos;s proprietary ATS.</Notice>}
      {hist.data && hist.data.reports.length > 0 && (
        <Card className="mt-6"><SectionTitle>Previous company analyses</SectionTitle>
          <div className="grid gap-2 sm:grid-cols-2">{hist.data.reports.slice(0, 8).map((h) => <div key={h.id} className="flex items-center justify-between rounded-lg bg-white/5 p-2.5 text-sm"><span className="text-slate-300">{h.companySlug === "general" ? "General" : h.companySlug} · {h.role}</span><Badge tone={h.overall >= 70 ? "green" : h.overall >= 50 ? "blue" : "amber"}>{h.overall}</Badge></div>)}</div>
        </Card>
      )}
    </div>
  );
}
