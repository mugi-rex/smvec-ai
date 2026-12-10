"use client";
import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { api } from "@/lib/client";
import { Btn, Card, ErrorBox, Field, inputCls, Notice, SectionTitle } from "./ui";

const TYPES = [
  { id: "placements", label: "Placement records", sample: "/samples/placements-template.csv", cols: "company, role, academic_year (2024-25), department, selected, avg_package, highest_package, skills, stages, eligible_branches" },
  { id: "cohorts", label: "Department cohort sizes (registered / eligible)", sample: "/samples/cohorts-template.csv", cols: "department, academic_year, registered, eligible" },
  { id: "students", label: "Verified student roster", sample: "/samples/students-template.csv", cols: "name, email, department, reg_no, cgpa, graduation_year, skills" },
];

export function ImportPanel({ onDone }: { onDone?: () => void }) {
  const [type, setType] = useState("placements");
  const [file, setFile] = useState<File | null>(null);
  const [clearDemo, setClearDemo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ imported: number; rejected: number; errors: string[] } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const t = TYPES.find((x) => x.id === type)!;

  async function go(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true); setErr(null); setRes(null);
    try {
      const fd = new FormData();
      fd.append("file", file); fd.append("type", type); fd.append("clearDemo", String(clearDemo));
      setRes(await api("/api/import", { method: "POST", body: fd }));
      setFile(null); if (ref.current) ref.current.value = "";
      onDone?.();
    } catch (e2) { setErr((e2 as Error).message); } finally { setBusy(false); }
  }
  return (
    <Card>
      <SectionTitle>Import verified data (CSV / Excel)</SectionTitle>
      <form onSubmit={go} className="grid gap-4 md:grid-cols-2">
        <Field label="Data type"><select className={inputCls} value={type} onChange={(e) => setType(e.target.value)}>{TYPES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></Field>
        <Field label="File (.csv, .xlsx, .xls — max 4 MB)"><input ref={ref} type="file" accept=".csv,.xlsx,.xls" className={inputCls} onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
        <div className="md:col-span-2 text-xs text-slate-400">Expected columns: <code className="text-slate-300">{t.cols}</code> · <a className="text-blue-300 underline" href={t.sample} download>download template</a></div>
        {type !== "students" && <label className="flex items-center gap-2 text-xs text-slate-400 md:col-span-2"><input type="checkbox" checked={clearDemo} onChange={(e) => setClearDemo(e.target.checked)} /> Remove DEMO data of this type after a successful import</label>}
        <div className="md:col-span-2"><Btn type="submit" loading={busy} disabled={!file}><Upload className="h-4 w-4" /> Import</Btn></div>
      </form>
      {err && <div className="mt-3"><ErrorBox>{err}</ErrorBox></div>}
      {res && <div className="mt-3"><Notice>Imported <b>{res.imported}</b> row(s); rejected <b>{res.rejected}</b>.{res.errors.length > 0 && <ul className="mt-1 list-disc pl-4">{res.errors.map((x) => <li key={x}>{x}</li>)}</ul>}</Notice></div>}
      <p className="mt-3 text-[11px] text-slate-500">Only import records you are authorised to share and have verified. Imports are recorded in the audit log.</p>
    </Card>
  );
}
