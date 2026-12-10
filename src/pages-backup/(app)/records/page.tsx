"use client";
import { useMemo, useState } from "react";
import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import { api, download, toCsv, useApi } from "@/lib/client";
import { ImportPanel } from "@/components/ImportPanel";
import { Badge, Btn, Card, Empty, ErrorBox, Field, inputCls, Notice, PageHeader, Spinner } from "@/components/ui";

type Rec = { id: number; company: string; role: string; academicYear: string; departmentCode: string; eligibleBranches: string | null; selected: number; avgPackage: number | null; highestPackage: number | null; skills: string[]; stages: string | null; info: string | null; isDemo: boolean; verified: boolean };
const blank = { id: 0, company: "", role: "", academicYear: "2024-25", departmentCode: "CSE", eligibleBranches: "", selected: 0, avgPackage: "", highestPackage: "", skills: "", stages: "", info: "" };

export default function RecordsPage() {
  const me = useApi<{ user: { role: string } }>("/api/me");
  const { data, loading, error, reload } = useApi<{ records: Rec[]; departments: { code: string }[] }>("/api/placements");
  const [q, setQ] = useState("");
  const [year, setYear] = useState("All");
  const [dept, setDept] = useState("All");
  const [form, setForm] = useState<typeof blank | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const staff = me.data?.user.role === "OFFICER" || me.data?.user.role === "ADMIN";
  const recs = data?.records ?? [];
  const years = Array.from(new Set(recs.map((r) => r.academicYear))).sort().reverse();
  const rows = useMemo(() => recs.filter((r) => (year === "All" || r.academicYear === year) && (dept === "All" || r.departmentCode === dept) && (!q || `${r.company} ${r.role}`.toLowerCase().includes(q.toLowerCase()))), [recs, q, year, dept]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true); setErr(null);
    const body = { company: form.company, role: form.role, academicYear: form.academicYear, departmentCode: form.departmentCode.toUpperCase(), eligibleBranches: form.eligibleBranches || null, selected: Number(form.selected), avgPackage: form.avgPackage === "" ? null : Number(form.avgPackage), highestPackage: form.highestPackage === "" ? null : Number(form.highestPackage), skills: form.skills.split(/[,;]/).map((s) => s.trim()).filter(Boolean), stages: form.stages || null, info: form.info || null };
    try {
      await api("/api/placements", { method: form.id ? "PUT" : "POST", json: form.id ? { ...body, id: form.id } : body });
      setForm(null); reload();
    } catch (e2) { setErr((e2 as Error).message); } finally { setBusy(false); }
  }
  async function del(id: number) {
    if (!confirm("Delete this record?")) return;
    await api(`/api/placements?id=${id}`, { method: "DELETE" }); reload();
  }

  if (loading || me.loading) return <Spinner />;
  if (error) return <ErrorBox>{error}</ErrorBox>;
  return (
    <div>
      <PageHeader title="Placement Records" subtitle="Company-wise recruitment records. Authorised placement officers can add, edit and import verified records." actions={<>
        <Btn variant="outline" onClick={() => download("placement-records.csv", toCsv(rows.map((r) => ({ company: r.company, role: r.role, academic_year: r.academicYear, department: r.departmentCode, selected: r.selected, avg_package: r.avgPackage, highest_package: r.highestPackage, skills: r.skills.join(";"), stages: r.stages, status: r.isDemo ? "DEMO" : "VERIFIED" }))), "text/csv")}><Download className="h-4 w-4" /> Export CSV</Btn>
        {staff && <Btn onClick={() => { setForm({ ...blank }); setErr(null); }}><Plus className="h-4 w-4" /> Add record</Btn>}
      </>} />
      {recs.some((r) => r.isDemo) && <div className="mb-4"><Notice tone="amber"><b>DEMO DATA</b> rows are fictional samples (anonymised company names). They are not real SMVEC records.</Notice></div>}

      {form && staff && (
        <Card className="mb-6">
          <h2 className="mb-3 font-semibold text-white">{form.id ? "Edit record" : "Add verified record"}</h2>
          <form onSubmit={save} className="grid gap-3 md:grid-cols-4">
            <Field label="Company"><input required className={inputCls} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></Field>
            <Field label="Job role"><input required className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} /></Field>
            <Field label="Recruitment year (YYYY-YY)"><input required pattern="\d{4}-\d{2}" className={inputCls} value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} /></Field>
            <Field label="Department"><select className={inputCls} value={form.departmentCode} onChange={(e) => setForm({ ...form, departmentCode: e.target.value })}>{(data?.departments ?? []).map((d) => <option key={d.code}>{d.code}</option>)}</select></Field>
            <Field label="Students selected"><input type="number" min={0} className={inputCls} value={form.selected} onChange={(e) => setForm({ ...form, selected: Number(e.target.value) })} /></Field>
            <Field label="Avg package (LPA)"><input type="number" step="0.1" min={0} className={inputCls} value={form.avgPackage} onChange={(e) => setForm({ ...form, avgPackage: e.target.value })} /></Field>
            <Field label="Highest package (LPA)"><input type="number" step="0.1" min={0} className={inputCls} value={form.highestPackage} onChange={(e) => setForm({ ...form, highestPackage: e.target.value })} /></Field>
            <Field label="Eligible branches"><input className={inputCls} value={form.eligibleBranches} onChange={(e) => setForm({ ...form, eligibleBranches: e.target.value })} /></Field>
            <div className="md:col-span-2"><Field label="Required skills (comma separated)"><input className={inputCls} value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} /></Field></div>
            <div className="md:col-span-2"><Field label="Recruitment stages"><input className={inputCls} value={form.stages} onChange={(e) => setForm({ ...form, stages: e.target.value })} /></Field></div>
            <div className="md:col-span-4"><Field label="Official company information / notes"><input className={inputCls} value={form.info} onChange={(e) => setForm({ ...form, info: e.target.value })} /></Field></div>
            {err && <div className="md:col-span-4"><ErrorBox>{err}</ErrorBox></div>}
            <div className="flex gap-2 md:col-span-4"><Btn type="submit" loading={busy}>Save record</Btn><Btn type="button" variant="ghost" onClick={() => setForm(null)}>Cancel</Btn></div>
          </form>
        </Card>
      )}

      <div className="mb-4 grid gap-3 md:grid-cols-[1fr_10rem_10rem]">
        <input className={inputCls} placeholder="Search company or role…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={inputCls} value={year} onChange={(e) => setYear(e.target.value)}><option>All</option>{years.map((y) => <option key={y}>{y}</option>)}</select>
        <select className={inputCls} value={dept} onChange={(e) => setDept(e.target.value)}><option>All</option>{(data?.departments ?? []).map((d) => <option key={d.code}>{d.code}</option>)}</select>
      </div>
      {!rows.length ? <Empty title="No records match" /> : (
        <Card className="overflow-x-auto !p-0">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead><tr className="border-b border-white/10 text-xs text-slate-500">{["Company", "Role", "Year", "Dept", "Selected", "Avg / Highest (LPA)", "Skills", "Stages", "Status", ""].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>{rows.slice(0, 200).map((r) => (
              <tr key={r.id} className="border-b border-white/5 align-top">
                <td className="p-3 text-white">{r.company}</td><td className="p-3 text-slate-300">{r.role}</td><td className="p-3 text-slate-300">{r.academicYear}</td><td className="p-3 text-slate-300">{r.departmentCode}</td><td className="p-3 text-slate-300">{r.selected}</td>
                <td className="p-3 text-slate-300">{r.avgPackage ?? "—"} / {r.highestPackage ?? "—"}</td><td className="max-w-48 p-3 text-xs text-slate-400">{r.skills.join(", ")}</td><td className="max-w-40 p-3 text-xs text-slate-400">{r.stages}</td>
                <td className="p-3">{r.isDemo ? <Badge tone="amber">DEMO</Badge> : <Badge tone="green">Verified</Badge>}</td>
                <td className="p-3">{staff && <div className="flex gap-1"><button className="rounded p-1.5 text-slate-400 hover:bg-white/10 hover:text-white" onClick={() => { setForm({ id: r.id, company: r.company, role: r.role, academicYear: r.academicYear, departmentCode: r.departmentCode, eligibleBranches: r.eligibleBranches ?? "", selected: r.selected, avgPackage: r.avgPackage?.toString() ?? "", highestPackage: r.highestPackage?.toString() ?? "", skills: r.skills.join(", "), stages: r.stages ?? "", info: r.info ?? "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }}><Pencil className="h-4 w-4" /></button><button className="rounded p-1.5 text-red-300 hover:bg-red-500/10" onClick={() => del(r.id)}><Trash2 className="h-4 w-4" /></button></div>}</td>
              </tr>))}</tbody>
          </table>
          {rows.length > 200 && <p className="p-3 text-xs text-slate-500">Showing first 200 of {rows.length} records. Use filters or export CSV.</p>}
        </Card>
      )}
      {staff && <div className="mt-6"><ImportPanel onDone={reload} /></div>}
    </div>
  );
}
