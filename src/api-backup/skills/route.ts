import { gapAnalysis } from "@/lib/analyzer";
import { route } from "@/lib/api";
import { RESOURCES } from "@/lib/roles";
import { getCompany, requirementsFor, studentContext } from "@/lib/server";
import { LEVEL_NAMES } from "@/lib/skills";

export const GET = route({}, async (req, user) => {
  const sp = new URL(req.url).searchParams;
  const ctx = await studentContext(user.id, sp.get("resumeId") ? Number(sp.get("resumeId")) : null);
  const slug = sp.get("company") || ctx.profile.targetCompanySlug;
  const role = sp.get("role") || ctx.profile.targetRole || "Software Engineer";
  const company = slug && slug !== "none" ? await getCompany(slug) : null;
  const jd = sp.get("jd") || null;
  const r = requirementsFor(company, role, jd);
  const gap = gapAnalysis(ctx.levels, r);
  return {
    company: company ? { slug: company.slug, name: company.name } : null,
    role: r.role,
    hasResume: !!ctx.resume,
    levels: ctx.levels,
    levelNames: LEVEL_NAMES,
    gap,
    recommendedProjects: r.projects,
    certifications: r.certs,
    resources: gap.priority.map((p) => ({ skill: p.name, ...RESOURCES[p.cat] })).filter((x) => x.url),
  };
});
