"use client";
import { useEffect, useState } from "react";
import type { CompanyProfile } from "@/db/schema";
import { useApi } from "@/lib/client";
import { Field, inputCls } from "./ui";

export type CompanyRow = { id: number; slug: string; name: string; industry: string; domains: string[]; careersUrl: string | null; overview: string; profile: CompanyProfile; isCustom: boolean };

export function useTarget() {
  const cs = useApi<{ companies: CompanyRow[]; roleNames: string[] }>("/api/companies");
  const prof = useApi<{ profile: { targetCompanySlug: string | null; targetRole: string | null } }>("/api/profile");
  const [company, setCompanyState] = useState("");
  const [role, setRole] = useState("Software Engineer");
  const [init, setInit] = useState(false);

  useEffect(() => {
    if (init || !cs.data || !prof.data) return;
    const sp = new URLSearchParams(window.location.search);
    const hasParam = sp.has("company");
    const c = hasParam ? (sp.get("company") ?? "") : (prof.data.profile.targetCompanySlug ?? "");
    const r = sp.get("role") ?? prof.data.profile.targetRole ?? cs.data.companies.find((x) => x.slug === c)?.profile.roles[0]?.name ?? "Software Engineer";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCompanyState(c); setRole(r); setInit(true);
  }, [cs.data, prof.data, init]);

  const companies = cs.data?.companies ?? [];
  const roleNames = cs.data?.roleNames ?? [];
  const companyObj = companies.find((c) => c.slug === company) ?? null;
  const companyRoles = companyObj?.profile.roles.map((r) => r.name) ?? [];
  const setCompany = (slug: string) => {
    setCompanyState(slug);
    const co = companies.find((c) => c.slug === slug);
    if (co && !co.profile.roles.some((r) => r.name === role)) setRole(co.profile.roles[0]?.name ?? role);
  };
  return { ready: init, loading: cs.loading || prof.loading, companies, roleNames, company, setCompany, role, setRole, companyObj, companyRoles };
}

export type Target = ReturnType<typeof useTarget>;

export function TargetPicker({ t, allowNone = true }: { t: Target; allowNone?: boolean }) {
  const others = t.roleNames.filter((r) => !t.companyRoles.includes(r));
  const groups = Array.from(new Set(t.companies.map((c) => (c.isCustom ? "User-added (unverified)" : c.profile.category))));
  return (
    <>
      <Field label="Target company">
        <select className={inputCls} value={t.company} onChange={(e) => t.setCompany(e.target.value)}>
          {allowNone && <option value="">General (no specific company)</option>}
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {t.companies.filter((c) => (c.isCustom ? "User-added (unverified)" : c.profile.category) === g).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </optgroup>
          ))}
        </select>
      </Field>
      <Field label="Job role">
        <select className={inputCls} value={t.role} onChange={(e) => t.setRole(e.target.value)}>
          {t.companyRoles.length > 0 && <optgroup label={`Roles at ${t.companyObj?.name}`}>{t.companyRoles.map((r) => <option key={r}>{r}</option>)}</optgroup>}
          <optgroup label={t.companyRoles.length ? "Other roles" : "Roles"}>{others.map((r) => <option key={r}>{r}</option>)}</optgroup>
        </select>
      </Field>
    </>
  );
}
