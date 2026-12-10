import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { adminRecords, companies, notifications, resumes, studentProfiles, type CompanyRole, type SkillEntry } from "@/db/schema";
import type { SessionUser } from "./auth";
import { levelsFromParsed, resolveRequirements, type Parsed } from "./analyzer";
import { roleTemplate } from "./roles";

export async function getProfile(userId: number) {
  const [p] = await db.select().from(studentProfiles).where(eq(studentProfiles.userId, userId));
  if (p) return p;
  const [created] = await db.insert(studentProfiles).values({ userId }).onConflictDoNothing().returning();
  if (created) return created;
  const [again] = await db.select().from(studentProfiles).where(eq(studentProfiles.userId, userId));
  return again;
}

export async function getCompany(slug?: string | null) {
  if (!slug) return null;
  const [c] = await db.select().from(companies).where(eq(companies.slug, slug));
  return c ?? null;
}

export async function audit(user: Pick<SessionUser, "id" | "name">, action: string, details?: string) {
  await db.insert(adminRecords).values({ actorId: user.id, actorName: user.name, action, details });
}

export async function notify(userId: number, title: string, body: string) {
  await db.insert(notifications).values({ userId, title, body });
}

export async function studentContext(userId: number, resumeId?: number | null) {
  const profile = await getProfile(userId);
  const rows = await db.select().from(resumes).where(eq(resumes.userId, userId)).orderBy(desc(resumes.createdAt));
  const resume = (resumeId ? rows.find((r) => r.id === resumeId) : rows[0]) ?? null;
  const parsed = (resume?.parsed as unknown as Parsed | undefined) ?? null;
  const levels = levelsFromParsed(parsed, (profile.skills ?? []) as SkillEntry[]);
  return { profile, resume, parsed, levels, resumeCount: rows.length };
}

/** Role requirements for a company (or generic role template when no company is chosen). */
export function requirementsFor(company: { name: string; profile: { roles: CompanyRole[]; } } | null, roleName: string, jd?: string | null) {
  const cr = company?.profile.roles.find((r) => r.name.toLowerCase() === roleName.toLowerCase());
  const tpl = roleTemplate(roleName);
  const role = cr ?? { name: roleName && roleName.length > 0 ? roleName : tpl.name, skills: tpl.skills, keywords: tpl.keywords };
  const req = resolveRequirements(role, jd, company?.name);
  if (!cr) {
    // custom role name – keep templates' degrees/projects/certs via roleTemplate fallback
    req.role = role.name;
  }
  return req;
}

/** Fetch text of a public job page (best-effort, SSRF-guarded). */
export async function fetchJobPage(url: string): Promise<string | null> {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return null;
    const h = u.hostname.toLowerCase();
    if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[?::1)/.test(h)) return null;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(u.toString(), { signal: ctrl.signal, headers: { "User-Agent": "SMVEC-AI-JobReader/1.0" } });
    clearTimeout(t);
    if (!res.ok) return null;
    const html = (await res.text()).slice(0, 400000);
    const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
    return text.length > 200 ? text.slice(0, 6000) : null;
  } catch {
    return null;
  }
}
