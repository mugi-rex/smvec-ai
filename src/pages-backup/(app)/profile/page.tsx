"use client";
import { useEffect, useState } from "react";
import { api, useApi } from "@/lib/client";
import { useTarget } from "@/components/TargetPicker";
import { Btn, Card, ErrorBox, Field, inputCls, Notice, PageHeader, SectionTitle, Spinner } from "@/components/ui";

type P = { user: { name: string; email: string; role: string }; profile: { departmentCode: string | null; regNo: string | null; studyYear: number | null; graduationYear: number | null; cgpa: number | null; targetCompanySlug: string | null; targetRole: string | null; bio: string | null; shareWithOfficers: boolean; consentResume: boolean }; departments: { code: string; name: string }[] };

export default function ProfilePage() {
  const { data, loading, error, reload } = useApi<P>("/api/profile");
  const t = useTarget();
  const [f, setF] = useState({ name: "", departmentCode: "", regNo: "", studyYear: "", graduationYear: "", cgpa: "", targetCompanySlug: "", targetRole: "", bio: "", shareWithOfficers: false });
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!data) return;
    const p = data.profile;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setF({ name: data.user.name, departmentCode: p.departmentCode ?? "", regNo: p.regNo ?? "", studyYear: p.studyYear?.toString() ?? "", graduationYear: p.graduationYear?.toString() ?? "", cgpa: p.cgpa?.toString() ?? "", targetCompanySlug: p.targetCompanySlug ?? "", targetRole: p.targetRole ?? "", bio: p.bio ?? "", shareWithOfficers: p.shareWithOfficers });
  }, [data]);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null); setMsg(null);
    try {
      await api("/api/profile", { method: "PUT", json: { name: f.name, departmentCode: f.departmentCode || null, regNo: f.regNo || null, studyYear: f.studyYear ? Number(f.studyYear) : null, graduationYear: f.graduationYear ? Number(f.graduationYear) : null, cgpa: f.cgpa ? Number(f.cgpa) : null, targetCompanySlug: f.targetCompanySlug || null, targetRole: f.targetRole || null, bio: f.bio || null, shareWithOfficers: f.shareWithOfficers } });
      setMsg("Profile saved."); reload();
    } catch (e2) { setErr((e2 as Error).message); } finally { setBusy(false); }
  }

  if (loading) return <Spinner />;
  if (error || !data) return <ErrorBox>{error ?? "Failed"}</ErrorBox>;
  const student = data.user.role === "STUDENT";
  const co = t.companies.find((c) => c.slug === f.targetCompanySlug);
  const roles = co ? co.profile.roles.map((r) => r.name) : t.roleNames;
  return (
    <div>
      <PageHeader title="My Profile" subtitle={`${data.user.email} · ${data.user.role === "OFFICER" ? "Placement Officer" : data.user.role === "ADMIN" ? "Administrator" : "Student"}`} />
      <form onSubmit={save} className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <SectionTitle>Personal & academic</SectionTitle>
          <Field label="Full name"><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required minLength={2} /></Field>
          {student && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Department"><select className={inputCls} value={f.departmentCode} onChange={(e) => setF({ ...f, departmentCode: e.target.value })}><option value="">Select…</option>{data.departments.map((d) => <option key={d.code} value={d.code}>{d.code} – {d.name}</option>)}</select></Field>
              <Field label="Register number"><input className={inputCls} value={f.regNo} onChange={(e) => setF({ ...f, regNo: e.target.value })} /></Field>
              <Field label="Current year of study"><select className={inputCls} value={f.studyYear} onChange={(e) => setF({ ...f, studyYear: e.target.value })}><option value="">—</option>{[1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}</select></Field>
              <Field label="Graduation year"><input type="number" className={inputCls} value={f.graduationYear} onChange={(e) => setF({ ...f, graduationYear: e.target.value })} min={2020} max={2040} /></Field>
              <Field label="CGPA (out of 10)"><input type="number" step="0.01" min={0} max={10} className={inputCls} value={f.cgpa} onChange={(e) => setF({ ...f, cgpa: e.target.value })} /></Field>
            </div>
          )}
          <Field label="About you (short)"><textarea className={inputCls} rows={3} maxLength={500} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></Field>
        </Card>
        {student && (
          <Card className="space-y-3">
            <SectionTitle>Career target</SectionTitle>
            <Field label="Target company"><select className={inputCls} value={f.targetCompanySlug} onChange={(e) => setF({ ...f, targetCompanySlug: e.target.value })}><option value="">None yet</option>{t.companies.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></Field>
            <Field label="Target role"><select className={inputCls} value={f.targetRole} onChange={(e) => setF({ ...f, targetRole: e.target.value })}><option value="">Select…</option>{roles.map((r) => <option key={r}>{r}</option>)}</select></Field>
            <SectionTitle>Privacy</SectionTitle>
            <label className="flex items-start gap-2 text-sm text-slate-300"><input type="checkbox" className="mt-1" checked={f.shareWithOfficers} onChange={(e) => setF({ ...f, shareWithOfficers: e.target.checked })} /><span>Allow placement officers to see my name, department, CGPA, skills and ATS score for candidate filtering. <span className="text-slate-500">Your resume text is never shared. You can turn this off at any time.</span></span></label>
            <Notice>Skills can be added and edited in the <a className="underline" href="/skills">Skill Gap Detector</a>.</Notice>
          </Card>
        )}
        <div className="lg:col-span-2">{err && <ErrorBox>{err}</ErrorBox>}{msg && <Notice>{msg}</Notice>}<div className="mt-3"><Btn type="submit" loading={busy}>Save profile</Btn></div></div>
      </form>
    </div>
  );
}
