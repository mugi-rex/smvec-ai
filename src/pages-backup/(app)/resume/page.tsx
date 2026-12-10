"use client";
import { useMemo, useRef, useState } from "react";
import { Trash2, Upload } from "lucide-react";
import { api, useApi } from "@/lib/client";
import { Badge, Bar, Btn, Card, Chips, Empty, ErrorBox, Field, inputCls, Notice, PageHeader, ScoreRing, SectionTitle, Spinner, Tabs } from "@/components/ui";
import { DownloadReport, ReportView, type AnyReport } from "@/components/ReportView";
import Link from "next/link";

/* eslint-disable @typescript-eslint/no-explicit-any */
type R = { id: number; label: string; filename: string; fileType: string; createdAt: string; parsed: any; report: AnyReport | null };

export default function ResumePage() {
  const { data, loading, reload } = useApi<{ resumes: R[] }>("/api/resumes");
  const [file, setFile] = useState<File | null>(null);
  const [label, setLabel] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [tab, setTab] = useState<"report" | "content" | "compare">("report");
  const [a, setA] = useState<number | null>(null);
  const [b, setB] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const resumes = data?.resumes ?? [];
  const current = resumes.find((r) => r.id === sel) ?? resumes[0];

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true); setErr(null);
    try {
      const fd = new FormData();
      fd.append("file", file); fd.append("label", label); fd.append("consent", String(consent));
      const r = await api<{ id: number }>("/api/resumes", { method: "POST", body: fd });
      setFile(null); setLabel(""); if (fileRef.current) fileRef.current.value = "";
      await reload(); setSel(r.id); setTab("report");
    } catch (e2) { setErr((e2 as Error).message); } finally { setBusy(false); }
  }
  async function remove(id: number) {
    if (!confirm("Delete this resume and its reports permanently?")) return;
    await api(`/api/resumes?id=${id}`, { method: "DELETE" });
    setSel(null); reload();
  }

  const ra = resumes.find((r) => r.id === (a ?? resumes[0]?.id));
  const rb = resumes.find((r) => r.id === (b ?? resumes[1]?.id));
  const cmp = useMemo(() => {
    if (!ra || !rb) return null;
    const sa = new Set<string>(ra.parsed.skills.map((s: any) => s.name));
    const sb = new Set<string>(rb.parsed.skills.map((s: any) => s.name));
    return { onlyA: [...sa].filter((x) => !sb.has(x)), onlyB: [...sb].filter((x) => !sa.has(x)), both: [...sa].filter((x) => sb.has(x)) };
  }, [ra, rb]);

  return (
    <div>
      <PageHeader title="Smart Resume Analyzer" subtitle="Upload a PDF or DOCX resume to extract content and receive an estimated ATS compatibility report. Upload several versions to compare them." />
      <Card className="mb-6">
        <form onSubmit={upload} className="grid gap-4 md:grid-cols-[1fr_1fr_auto]">
          <Field label="Resume file (PDF or DOCX, max 5 MB)"><input ref={fileRef} type="file" accept=".pdf,.docx" className={inputCls} onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
          <Field label="Version label (optional)"><input className={inputCls} placeholder="e.g. Software roles v2" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={60} /></Field>
          <div className="flex items-end"><Btn type="submit" loading={busy} disabled={!file || !consent}><Upload className="h-4 w-4" /> Analyze</Btn></div>
          <label className="flex items-start gap-2 text-xs text-slate-400 md:col-span-3">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
            I consent to SMVEC AI processing my resume to generate analysis. My resume is stored privately, is not shown to officers unless I choose to share my profile, and can be deleted at any time.
          </label>
          {err && <div className="md:col-span-3"><ErrorBox>{err}</ErrorBox></div>}
        </form>
      </Card>

      {loading ? <Spinner /> : !resumes.length ? (
        <Empty title="No resumes yet" hint="Upload your first resume above to see your ATS score, detected skills and improvement tips." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
          <div className="space-y-2">
            <SectionTitle hint={`${resumes.length} version${resumes.length > 1 ? "s" : ""}`}>Your resumes</SectionTitle>
            {resumes.map((r) => (
              <button key={r.id} onClick={() => { setSel(r.id); setTab("report"); }} className={`glass glass-hover w-full p-3 text-left ${current?.id === r.id ? "!border-blue-400/60" : ""}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium text-white">{r.label}</span>
                  <Badge tone={(r.report?.overall ?? 0) >= 70 ? "green" : (r.report?.overall ?? 0) >= 50 ? "blue" : "amber"}>{r.report?.overall ?? "—"}</Badge>
                </div>
                <p className="mt-1 truncate text-[11px] text-slate-500">{r.filename} · {new Date(r.createdAt).toLocaleDateString()}</p>
              </button>
            ))}
          </div>

          <div>
            <Tabs items={[{ id: "report", label: "ATS report" }, { id: "content", label: "Extracted content" }, { id: "compare", label: "Compare versions" }]} value={tab} onChange={setTab} />
            {tab === "report" && current && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-white">{current.label}</h2>
                  <div className="flex gap-2">
                    {current.report && <DownloadReport report={current.report} name={`smvec-ai-report-${current.label.replace(/\W+/g, "-")}`} />}
                    <Btn variant="danger" onClick={() => remove(current.id)}><Trash2 className="h-4 w-4" /></Btn>
                  </div>
                </div>
                {current.report ? <ReportView report={current.report} /> : <Empty title="No report available" />}
                <Notice>Want to see how this resume fits a specific company and role? <Link href="/ats" className="underline">Open ATS Analysis →</Link></Notice>
              </div>
            )}
            {tab === "content" && current && <Content p={current.parsed} />}
            {tab === "compare" && (
              resumes.length < 2 ? <Empty title="Upload at least two versions to compare" /> : (
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Version A"><select className={inputCls} value={ra?.id} onChange={(e) => setA(Number(e.target.value))}>{resumes.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select></Field>
                    <Field label="Version B"><select className={inputCls} value={rb?.id} onChange={(e) => setB(Number(e.target.value))}>{resumes.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select></Field>
                  </div>
                  {ra && rb && ra.report && rb.report && (
                    <>
                      <Card>
                        <div className="mb-4 flex items-center justify-around">
                          <ScoreRing value={ra.report.overall} label={ra.label} />
                          <div className="text-center"><p className="text-2xl font-bold text-white">{rb.report.overall - ra.report.overall > 0 ? "+" : ""}{rb.report.overall - ra.report.overall}</p><p className="text-xs text-slate-500">B vs A</p></div>
                          <ScoreRing value={rb.report.overall} label={rb.label} />
                        </div>
                        <table className="w-full text-sm">
                          <thead><tr className="text-left text-xs text-slate-500"><th className="py-1">Dimension</th><th>A</th><th>B</th><th>Δ</th></tr></thead>
                          <tbody>{Object.keys(ra.report.dimensions).map((k) => { const d = rb.report!.dimensions[k] - ra.report!.dimensions[k]; return <tr key={k} className="border-t border-white/5"><td className="py-1.5 text-slate-300">{ra.report!.labels[k]}</td><td>{ra.report!.dimensions[k]}</td><td>{rb.report!.dimensions[k]}</td><td className={d > 0 ? "text-emerald-400" : d < 0 ? "text-red-400" : "text-slate-500"}>{d > 0 ? "+" : ""}{d}</td></tr>; })}</tbody>
                        </table>
                      </Card>
                      {cmp && <div className="grid gap-4 md:grid-cols-3"><Card><SectionTitle>Only in A</SectionTitle><Chips items={cmp.onlyA} tone="blue" /></Card><Card><SectionTitle>In both</SectionTitle><Chips items={cmp.both} tone="slate" /></Card><Card><SectionTitle>Only in B</SectionTitle><Chips items={cmp.onlyB} tone="violet" /></Card></div>}
                    </>
                  )}
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Content({ p }: { p: any }) {
  const List = ({ t, items }: { t: string; items: string[] }) => <Card><SectionTitle>{t}</SectionTitle>{items?.length ? <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">{items.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className="text-sm text-slate-500">Nothing detected</p>}</Card>;
  return (
    <div className="space-y-4">
      <Card><SectionTitle>Technical skills detected ({p.skills.length})</SectionTitle>
        <div className="grid gap-2 sm:grid-cols-2">{p.skills.slice(0, 20).map((s: any) => <Bar key={s.name} label={`${s.name} · ${s.cat}`} value={(s.level / 3) * 100} right={["", "Beginner", "Intermediate", "Advanced"][s.level]} />)}</div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card><SectionTitle>Programming languages</SectionTitle><Chips items={p.languages} tone="cyan" /></Card>
        <Card><SectionTitle>Contact & links</SectionTitle><ul className="space-y-1 text-sm text-slate-300"><li>Email: {p.contact.email ?? "—"}</li><li>Phone: {p.contact.phone ?? "—"}</li><li>LinkedIn: {p.contact.linkedin ?? "—"}</li><li>GitHub: {p.contact.github ?? "—"}</li><li>CGPA: {p.cgpa ?? "—"}</li></ul></Card>
        <List t="Education" items={p.education} /><List t="Projects" items={p.projects} /><List t="Internships" items={p.internships} /><List t="Work experience" items={p.experience} /><List t="Certifications" items={p.certifications} /><List t="Achievements" items={p.achievements} />
      </div>
      <Card><SectionTitle>Relevant keywords</SectionTitle><Chips items={p.keywords} tone="violet" /></Card>
    </div>
  );
}
