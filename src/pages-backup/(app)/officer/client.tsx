"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { api, download, toCsv, useApi } from "@/lib/client";
import { ROLE_NAMES } from "@/lib/roles";
import { ImportPanel } from "@/components/ImportPanel";
import { Badge, Btn, Card, DemoBadge, Empty, ErrorBox, Field, inputCls, Notice, PageHeader, SectionTitle, Spinner, Stat, Tabs } from "@/components/ui";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Cand = { userId: number; name: string; demo: boolean; regNo: string | null; dept: string | null; cgpa: number | null; ats: number | null; skills: string[]; match: number | null; shortlist: { status: string } | null };
type Req = { id: number; recruiterId: number | null; company: string; role: string; description: string | null; minCgpa: number | null; branches: string[]; skills: string[]; openings: number | null; status: string };
type Rec = { id: number; name: string; companyName: string; email: string; status: string };
type SL = { id: number; requirementId: number; status: string; note: string | null; userId: number; name: string };

export default function OfficerClient() {
  const [tab, setTab] = useState<"cand" | "req" | "rec" | "reports">("cand");
  const reqs = useApi<{ requirements: Req[]; recruiters: Rec[]; shortlists: SL[] }>("/api/officer/requirements");
  const depts = useApi<{ departments: { code: string }[]; records: { selected: number; isDemo: boolean }[] }>("/api/placements");
  const [fl, setFl] = useState({ dept: "", minCgpa: "", minAts: "", skills: "", q: "", role: "", requirementId: "" });
  const [cands, setCands] = useState<Cand[] | null>(null);
  const [notice, setNotice] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function search() {
    setErr(null);
    const p = new URLSearchParams();
    Object.entries(fl).forEach(([k, v]) => v && p.set(k, v));
    try { const r = await api<{ candidates: Cand[]; notice: string }>(`/api/officer/candidates?${p}`); setCands(r.candidates); setNotice(r.notice); } catch (e) { setErr((e as Error).message); }
  }
  useEffect(() => { search(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [fl.requirementId]);

  function applyReq(id: string) {
    const r = reqs.data?.requirements.find((x) => x.id === Number(id));
    setFl((f) => ({ ...f, requirementId: id, role: r?.role && ROLE_NAMES.includes(r.role) ? r.role : f.role, minCgpa: r?.minCgpa?.toString() ?? "", dept: r && r.branches.length === 1 ? r.branches[0] : "", skills: r?.skills.slice(0, 3).join(", ") ?? "" }));
  }
  async function shortlist(c: Cand, status: string) {
    if (!fl.requirementId) return;
    await api("/api/officer/requirements", { method: "PUT", json: { requirementId: Number(fl.requirementId), studentUserId: c.userId, status } });
    setMsg(`${c.name}: ${status}`); search(); reqs.reload();
  }

  const [rf, setRf] = useState({ recruiterId: "", company: "", role: "", description: "", minCgpa: "", branches: [] as string[], skills: "", openings: "" });
  async function addReq(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    try {
      await api("/api/officer/requirements", { method: "POST", json: { recruiterId: rf.recruiterId ? Number(rf.recruiterId) : null, company: rf.company, role: rf.role, description: rf.description || undefined, minCgpa: rf.minCgpa ? Number(rf.minCgpa) : null, branches: rf.branches, skills: rf.skills.split(/[,;]/).map((s) => s.trim()).filter(Boolean), openings: rf.openings ? Number(rf.openings) : null } });
      setRf({ recruiterId: "", company: "", role: "", description: "", minCgpa: "", branches: [], skills: "", openings: "" }); reqs.reload(); setMsg("Requirement created.");
    } catch (e2) { setErr((e2 as Error).message); }
  }
  const [cf, setCf] = useState({ name: "", companyName: "", email: "" });
  async function addRec(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    try { await api("/api/officer/recruiters", { method: "POST", json: cf }); setCf({ name: "", companyName: "", email: "" }); reqs.reload(); } catch (e2) { setErr((e2 as Error).message); }
  }

  if (reqs.loading) return <Spinner />;
  const R = reqs.data?.requirements ?? [];
  const placed = (depts.data?.records ?? []).reduce((a, b) => a + b.selected, 0);

  return (
    <div>
      <PageHeader title="Placement Officer Dashboard" subtitle="Candidate filtering, job requirements, recruiters and reports. Filters support — never replace — human review." actions={<><Link href="/insights"><Btn variant="outline">Analytics</Btn></Link><Link href="/advisor"><Btn variant="outline">Improvement Advisor</Btn></Link></>} />
      <div className="mb-5 grid gap-4 sm:grid-cols-4"><Stat label="Open requirements" value={R.filter((r) => r.status === "OPEN").length} /><Stat label="Recruiters" value={reqs.data?.recruiters.length ?? 0} /><Stat label="Shortlisted candidates" value={reqs.data?.shortlists.filter((s) => s.status === "Shortlisted").length ?? 0} /><Stat label="Selections in records" value={placed} sub={depts.data?.records.some((r) => r.isDemo) ? <DemoBadge /> : "verified"} /></div>
      {msg && <div className="mb-3"><Notice>{msg}</Notice></div>}
      {err && <div className="mb-3"><ErrorBox>{err}</ErrorBox></div>}
      <Tabs items={[{ id: "cand", label: "Candidate search" }, { id: "req", label: "Job requirements" }, { id: "rec", label: "Recruiters & portal" }, { id: "reports", label: "Import & reports" }]} value={tab} onChange={setTab} />

      {tab === "cand" && (
        <div className="space-y-4">
          <Notice tone="amber">{notice || "Only students who opted in (or institution-verified roster entries) appear. Resume text is never shown. Filtering is decision support only — no student is automatically rejected."}</Notice>
          <Card>
            <div className="grid gap-3 md:grid-cols-4">
              <Field label="Apply a job requirement"><select className={inputCls} value={fl.requirementId} onChange={(e) => applyReq(e.target.value)}><option value="">— none —</option>{R.map((r) => <option key={r.id} value={r.id}>{r.company} · {r.role}</option>)}</select></Field>
              <Field label="Department"><select className={inputCls} value={fl.dept} onChange={(e) => setFl({ ...fl, dept: e.target.value })}><option value="">All</option>{depts.data?.departments.map((d) => <option key={d.code}>{d.code}</option>)}</select></Field>
              <Field label="Min CGPA"><input type="number" step="0.1" className={inputCls} value={fl.minCgpa} onChange={(e) => setFl({ ...fl, minCgpa: e.target.value })} /></Field>
              <Field label="Min ATS score"><input type="number" className={inputCls} value={fl.minAts} onChange={(e) => setFl({ ...fl, minAts: e.target.value })} /></Field>
              <Field label="Must have skills (comma)"><input className={inputCls} placeholder="Python, SQL" value={fl.skills} onChange={(e) => setFl({ ...fl, skills: e.target.value })} /></Field>
              <Field label="Skill match for role"><select className={inputCls} value={fl.role} onChange={(e) => setFl({ ...fl, role: e.target.value })}><option value="">No role match</option>{ROLE_NAMES.map((r) => <option key={r}>{r}</option>)}</select></Field>
              <Field label="Name / reg no"><input className={inputCls} value={fl.q} onChange={(e) => setFl({ ...fl, q: e.target.value })} /></Field>
              <div className="flex items-end gap-2"><Btn onClick={search}>Search</Btn><Btn variant="outline" onClick={() => cands && download("candidates.csv", toCsv(cands.map((c) => ({ name: c.name, reg_no: c.regNo, department: c.dept, cgpa: c.cgpa, ats_score: c.ats, role_match: c.match, skills: c.skills.join("; "), shortlist: c.shortlist?.status ?? "" }))), "text/csv")}><Download className="h-4 w-4" /></Btn></div>
            </div>
          </Card>
          {!cands ? <Spinner /> : !cands.length ? <Empty title="No candidates match these filters" hint="Relax a filter, or ask students to enable sharing in their profile." /> : (
            <Card className="overflow-x-auto !p-0"><table className="w-full min-w-[820px] text-left text-sm"><thead><tr className="border-b border-white/10 text-xs text-slate-500"><th className="p-3">Candidate</th><th>Dept</th><th>CGPA</th><th>ATS (est.)</th><th>{fl.role ? "Role match" : ""}</th><th>Skills</th><th>{fl.requirementId ? "Decision (human)" : ""}</th></tr></thead>
              <tbody>{cands.map((c) => <tr key={c.userId} className="border-b border-white/5 align-top"><td className="p-3 text-white">{c.name} {c.demo && <DemoBadge />}<p className="text-[11px] text-slate-500">{c.regNo}</p></td><td>{c.dept}</td><td>{c.cgpa ?? "—"}</td><td>{c.ats ?? "—"}</td><td>{c.match !== null ? `${c.match}%` : ""}</td><td className="max-w-64 pr-3 text-xs text-slate-400">{c.skills.slice(0, 8).join(", ")}</td>
                <td className="pr-3">{fl.requirementId ? <div className="flex flex-wrap items-center gap-1">{c.shortlist && <Badge tone={c.shortlist.status === "Shortlisted" ? "green" : "amber"}>{c.shortlist.status}</Badge>}<Btn variant="ghost" onClick={() => shortlist(c, "Shortlisted")}>Shortlist</Btn><Btn variant="ghost" onClick={() => shortlist(c, "On hold")}>Hold</Btn></div> : null}</td></tr>)}</tbody></table></Card>
          )}
        </div>
      )}

      {tab === "req" && (
        <div className="space-y-4">
          <Card><SectionTitle>New job requirement</SectionTitle>
            <form onSubmit={addReq} className="grid gap-3 md:grid-cols-4">
              <Field label="Recruiter"><select className={inputCls} value={rf.recruiterId} onChange={(e) => setRf({ ...rf, recruiterId: e.target.value })}><option value="">— none —</option>{reqs.data?.recruiters.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.companyName})</option>)}</select></Field>
              <Field label="Company"><input required className={inputCls} value={rf.company} onChange={(e) => setRf({ ...rf, company: e.target.value })} /></Field>
              <Field label="Role"><input required className={inputCls} value={rf.role} onChange={(e) => setRf({ ...rf, role: e.target.value })} /></Field>
              <Field label="Openings"><input type="number" min={0} className={inputCls} value={rf.openings} onChange={(e) => setRf({ ...rf, openings: e.target.value })} /></Field>
              <Field label="Min CGPA"><input type="number" step="0.1" className={inputCls} value={rf.minCgpa} onChange={(e) => setRf({ ...rf, minCgpa: e.target.value })} /></Field>
              <div className="md:col-span-3"><Field label="Required skills (comma)"><input className={inputCls} value={rf.skills} onChange={(e) => setRf({ ...rf, skills: e.target.value })} /></Field></div>
              <div className="md:col-span-4"><span className="mb-1 block text-xs text-slate-400">Eligible branches</span><div className="flex flex-wrap gap-1.5">{depts.data?.departments.map((d) => <button type="button" key={d.code} onClick={() => setRf((s) => ({ ...s, branches: s.branches.includes(d.code) ? s.branches.filter((x) => x !== d.code) : [...s.branches, d.code] }))} className={`rounded-full border px-2.5 py-1 text-xs ${rf.branches.includes(d.code) ? "border-blue-400/60 bg-blue-500/20 text-white" : "border-white/10 text-slate-400"}`}>{d.code}</button>)}</div></div>
              <div className="md:col-span-4"><Field label="Job description"><textarea className={inputCls} rows={2} value={rf.description} onChange={(e) => setRf({ ...rf, description: e.target.value })} /></Field></div>
              <div className="md:col-span-4"><Btn type="submit">Create requirement</Btn></div>
            </form></Card>
          {!R.length ? <Empty title="No requirements yet" /> : R.map((r) => {
            const sl = reqs.data?.shortlists.filter((s) => s.requirementId === r.id) ?? [];
            return <Card key={r.id}><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-semibold text-white">{r.company} · {r.role}</h3><p className="text-xs text-slate-500">Min CGPA {r.minCgpa ?? "—"} · Branches {r.branches.join(", ") || "any"} · Openings {r.openings ?? "—"}</p></div>
              <div className="flex items-center gap-2"><Badge tone={r.status === "OPEN" ? "green" : "slate"}>{r.status}</Badge><Btn variant="ghost" onClick={async () => { await api("/api/officer/requirements", { method: "PATCH", json: { id: r.id, status: r.status === "OPEN" ? "CLOSED" : "OPEN" } }); reqs.reload(); }}>{r.status === "OPEN" ? "Close" : "Reopen"}</Btn><Btn variant="outline" onClick={() => { applyReq(String(r.id)); setTab("cand"); }}>Find eligible</Btn><Btn variant="danger" onClick={async () => { if (confirm("Delete requirement?")) { await api(`/api/officer/requirements?id=${r.id}`, { method: "DELETE" }); reqs.reload(); } }}><Trash2 className="h-4 w-4" /></Btn></div></div>
              <div className="mt-2 flex flex-wrap gap-1">{r.skills.map((s) => <Badge key={s} tone="slate">{s}</Badge>)}</div>
              {r.description && <p className="mt-2 text-sm text-slate-400">{r.description}</p>}
              {sl.length > 0 && <div className="mt-3 border-t border-white/10 pt-3"><p className="mb-1 text-xs text-slate-500">Human-reviewed shortlist</p><div className="flex flex-wrap gap-1.5">{sl.map((s) => <Badge key={s.id} tone={s.status === "Shortlisted" ? "green" : "amber"}>{s.name} · {s.status}</Badge>)}</div></div>}</Card>;
          })}
        </div>
      )}

      {tab === "rec" && (
        <div className="space-y-4">
          <Notice><b>Recruiter portal (concept):</b> recruiters submit job requirements, descriptions, eligibility and required skills; officers review and publish them here, then view authorised candidate profiles and shortlist eligible applicants. Recruiters never receive resumes or personal data without officer review and student consent. External recruiter logins can be added by extending the role model.</Notice>
          <Card><SectionTitle>Add recruiter</SectionTitle><form onSubmit={addRec} className="grid gap-3 md:grid-cols-4"><Field label="Name"><input required className={inputCls} value={cf.name} onChange={(e) => setCf({ ...cf, name: e.target.value })} /></Field><Field label="Company"><input required className={inputCls} value={cf.companyName} onChange={(e) => setCf({ ...cf, companyName: e.target.value })} /></Field><Field label="Email"><input required type="email" className={inputCls} value={cf.email} onChange={(e) => setCf({ ...cf, email: e.target.value })} /></Field><div className="flex items-end"><Btn type="submit">Add</Btn></div></form></Card>
          {reqs.data?.recruiters.map((r) => <Card key={r.id} className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-white">{r.name} <span className="text-slate-500">· {r.companyName}</span></p><p className="text-xs text-slate-500">{r.email}</p></div><div className="flex items-center gap-2"><Badge tone={r.status === "ACTIVE" ? "green" : "red"}>{r.status}</Badge><Btn variant="ghost" onClick={async () => { await api("/api/officer/recruiters", { method: "PATCH", json: { id: r.id, status: r.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" } }); reqs.reload(); }}>{r.status === "ACTIVE" ? "Suspend" : "Activate"}</Btn><Btn variant="danger" onClick={async () => { if (confirm("Delete recruiter?")) { await api(`/api/officer/recruiters?id=${r.id}`, { method: "DELETE" }); reqs.reload(); } }}><Trash2 className="h-4 w-4" /></Btn></div></Card>)}
        </div>
      )}

      {tab === "reports" && (
        <div className="space-y-4">
          <ImportPanel onDone={() => { depts.reload(); search(); }} />
          <Card><SectionTitle>Reports & analytics</SectionTitle><div className="flex flex-wrap gap-2"><Link href="/insights"><Btn variant="outline">Placement analytics</Btn></Link><Link href="/advisor"><Btn variant="outline">Department skill gaps & training</Btn></Link><Link href="/records"><Btn variant="outline">Company recruitment records</Btn></Link><Btn variant="outline" onClick={() => cands && download("candidates.csv", toCsv(cands.map((c) => ({ name: c.name, reg_no: c.regNo, department: c.dept, cgpa: c.cgpa, ats_score: c.ats, skills: c.skills.join("; ") }))), "text/csv")}>Export current candidate list</Btn></div></Card>
        </div>
      )}
    </div>
  );
}
