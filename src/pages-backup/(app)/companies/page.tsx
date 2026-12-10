"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { api, useApi } from "@/lib/client";
import { Badge, Btn, Card, Empty, ErrorBox, Field, inputCls, Notice, PageHeader, Spinner } from "@/components/ui";
import type { CompanyRow } from "@/components/TargetPicker";

export default function CompaniesPage() {
  const router = useRouter();
  const { data, loading, error } = useApi<{ companies: CompanyRow[]; roleNames: string[] }>("/api/companies");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [industry, setIndustry] = useState("All");
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ name: "", industry: "", careersUrl: "", overview: "", kind: "product", roles: ["Software Engineer"] as string[], jd: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const list = data?.companies ?? [];
  const cats = ["All", ...Array.from(new Set(list.map((c) => (c.isCustom ? "User-added" : c.profile.category))))];
  const industries = ["All", ...Array.from(new Set(list.map((c) => c.industry))).sort()];
  const filtered = useMemo(() => list.filter((c) => (cat === "All" || (c.isCustom ? "User-added" : c.profile.category) === cat) && (industry === "All" || c.industry === industry) && (!q || (c.name + c.industry + c.domains.join(" ")).toLowerCase().includes(q.toLowerCase()))), [list, q, cat, industry]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const r = await api<{ company: { slug: string } }>("/api/companies", { method: "POST", json: { ...f, jd: f.jd || undefined } });
      router.push(`/companies/${r.company.slug}`);
    } catch (e2) { setErr((e2 as Error).message); setBusy(false); }
  }
  const toggleRole = (r: string) => setF((s) => ({ ...s, roles: s.roles.includes(r) ? s.roles.filter((x) => x !== r) : [...s.roles, r].slice(0, 6) }));

  return (
    <div>
      <PageHeader title="Company Intelligence" subtitle="Search any company — on-campus or off-campus — and prepare for its specific roles. Can't find yours? Add it." actions={<Btn onClick={() => setShow((s) => !s)}><Plus className="h-4 w-4" /> Add a company</Btn>} />
      {show && (
        <Card className="mb-6">
          <form onSubmit={add} className="grid gap-4 md:grid-cols-2">
            <Field label="Company name"><input className={inputCls} required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Industry"><input className={inputCls} placeholder="e.g. FinTech, Healthcare IT" value={f.industry} onChange={(e) => setF({ ...f, industry: e.target.value })} /></Field>
            <Field label="Official careers page URL (optional)"><input type="url" className={inputCls} placeholder="https://…" value={f.careersUrl} onChange={(e) => setF({ ...f, careersUrl: e.target.value })} /></Field>
            <Field label="Company type (shapes the default recruitment pattern)">
              <select className={inputCls} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
                <option value="product">Product / SaaS</option><option value="services">IT services / consulting</option><option value="bigtech">Big tech</option><option value="hardware">Hardware / semiconductors</option>
              </select>
            </Field>
            <div className="md:col-span-2"><span className="mb-1 block text-xs font-medium text-slate-400">Roles hired (up to 6)</span>
              <div className="flex flex-wrap gap-1.5">{(data?.roleNames ?? []).map((r) => <button type="button" key={r} onClick={() => toggleRole(r)} className={`rounded-full border px-2.5 py-1 text-xs ${f.roles.includes(r) ? "border-blue-400/60 bg-blue-500/20 text-white" : "border-white/10 text-slate-400"}`}>{r}</button>)}</div></div>
            <div className="md:col-span-2"><Field label="Job description (optional — improves required skills)"><textarea className={inputCls} rows={4} value={f.jd} onChange={(e) => setF({ ...f, jd: e.target.value })} /></Field></div>
            <div className="md:col-span-2"><Notice tone="amber">User-added companies are <b>unverified</b>. Requirements are generated from role templates and your job description. Always confirm details on the official careers page.</Notice></div>
            {err && <div className="md:col-span-2"><ErrorBox>{err}</ErrorBox></div>}
            <div className="md:col-span-2"><Btn type="submit" loading={busy}>Add company</Btn></div>
          </form>
        </Card>
      )}
      <div className="mb-5 grid gap-3 md:grid-cols-[1fr_14rem_14rem]">
        <div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" /><input className={`${inputCls} pl-9`} placeholder="Search by company, industry or technology domain…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className={inputCls} value={cat} onChange={(e) => setCat(e.target.value)}>{cats.map((c) => <option key={c}>{c}</option>)}</select>
        <select className={inputCls} value={industry} onChange={(e) => setIndustry(e.target.value)}>{industries.map((c) => <option key={c} value={c}>{c === "All" ? "All industries" : c}</option>)}</select>
      </div>
      {loading ? <Spinner /> : error ? <ErrorBox>{error}</ErrorBox> : !filtered.length ? (
        <Empty title={`No company matches “${q}”`} hint="You can add any company, including ones that don't visit SMVEC." action={<Btn onClick={() => { setShow(true); setF((s) => ({ ...s, name: q })); }}>Add “{q || "a company"}”</Btn>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <Link key={c.slug} href={`/companies/${c.slug}`} className="glass glass-hover block p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-lg font-semibold text-white">{c.name}</h3>
                <Badge tone={c.isCustom ? "amber" : c.profile.category === "Technology" ? "blue" : "violet"}>{c.isCustom ? "User-added" : c.profile.category === "Technology" ? "Tech" : "IT & Consulting"}</Badge>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">{c.industry}</p>
              <p className="mt-3 line-clamp-2 text-sm text-slate-400">{c.overview}</p>
              <div className="mt-3 flex flex-wrap gap-1">{c.profile.roles.slice(0, 3).map((r) => <Badge key={r.name} tone="slate">{r.name}</Badge>)}{c.profile.roles.length > 3 && <Badge tone="slate">+{c.profile.roles.length - 3}</Badge>}</div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
