import { and, desc, eq, gt, avg } from "drizzle-orm";
import { db } from "@/db";
import { interviewResults, jobApplications, jobOpportunities, resumeReports, roadmapMilestones, roadmaps } from "@/db/schema";
import { gapAnalysis } from "@/lib/analyzer";
import { route } from "@/lib/api";
import { TRENDS, RADAR_LAST_REVIEWED } from "@/lib/radar-data";
import { getCompany, requirementsFor, studentContext } from "@/lib/server";

export const GET = route({}, async (_req, user) => {
  const ctx = await studentContext(user.id);
  const p = ctx.profile;
  const company = await getCompany(p.targetCompanySlug);
  const role = p.targetRole || "Software Engineer";
  const req = requirementsFor(company, role);
  const gap = gapAnalysis(ctx.levels, req);

  const [lastCompanyReport] = p.targetCompanySlug
    ? await db.select().from(resumeReports).where(and(eq(resumeReports.userId, user.id), eq(resumeReports.companySlug, p.targetCompanySlug))).orderBy(desc(resumeReports.createdAt)).limit(1)
    : [];

  const [rm] = await db.select().from(roadmaps).where(and(eq(roadmaps.userId, user.id), eq(roadmaps.active, true))).limit(1);
  let roadmap: { title: string; percent: number; done: number; total: number; next: string | null } | null = null;
  if (rm) {
    const ms = await db.select().from(roadmapMilestones).where(eq(roadmapMilestones.roadmapId, rm.id));
    const done = ms.filter((m) => m.done).length;
    roadmap = { title: rm.title, percent: ms.length ? Math.round((done / ms.length) * 100) : 0, done, total: ms.length, next: ms.find((m) => !m.done)?.title ?? null };
  }
  const [iv] = await db.select({ a: avg(interviewResults.overall) }).from(interviewResults).where(eq(interviewResults.userId, user.id));
  const history = await db.select({ overall: interviewResults.overall, createdAt: interviewResults.createdAt }).from(interviewResults).where(eq(interviewResults.userId, user.id)).orderBy(desc(interviewResults.createdAt)).limit(8);
  const apps = await db.select({ id: jobApplications.id, status: jobApplications.status, title: jobOpportunities.title, company: jobOpportunities.company }).from(jobApplications).innerJoin(jobOpportunities, eq(jobOpportunities.id, jobApplications.jobId)).where(eq(jobApplications.userId, user.id)).orderBy(desc(jobApplications.updatedAt));
  const interviewAvg = iv.a ? Math.round(Number(iv.a)) : null;
  const ats = p.atsScore;
  const components = [
    { key: "Resume ATS score", weight: 30, value: ats ?? 0, available: ats !== null },
    { key: "Skill match", weight: 30, value: gap.matchPercent, available: !!ctx.resume || (p.skills ?? []).length > 0 },
    { key: "Roadmap progress", weight: 15, value: roadmap?.percent ?? 0, available: !!roadmap },
    { key: "Mock interview", weight: 15, value: interviewAvg ?? 0, available: interviewAvg !== null },
    { key: "Application activity", weight: 10, value: Math.min(apps.length, 5) * 20, available: apps.length > 0 },
  ];
  const readiness = Math.round(components.reduce((a, c) => a + (c.value * c.weight) / 100, 0));

  const next: { text: string; href: string }[] = [];
  if (!ctx.resume) next.push({ text: "Upload your resume to get your ATS score", href: "/resume" });
  if (!p.targetCompanySlug) next.push({ text: "Choose a target company and role", href: "/companies" });
  else if (!lastCompanyReport) next.push({ text: `Run a company-specific ATS analysis for ${company?.name}`, href: "/ats" });
  if (!roadmap) next.push({ text: "Generate your personalised roadmap", href: "/roadmap" });
  else if (roadmap.next) next.push({ text: `Next milestone: ${roadmap.next}`, href: "/roadmap" });
  if (interviewAvg === null) next.push({ text: "Take your first AI mock interview", href: "/interview" });
  if (gap.priority[0]) next.push({ text: `Close your top skill gap: ${gap.priority[0].name}`, href: "/skills" });
  if (!apps.length) next.push({ text: "Save an off-campus opportunity to start tracking", href: "/jobs" });

  void gt;
  return {
    profile: p, user,
    target: { company: company ? { slug: company.slug, name: company.name } : null, role },
    ats, companyScore: lastCompanyReport?.overall ?? null,
    skillMatch: gap.matchPercent, topGaps: gap.priority.slice(0, 4),
    readiness, components, roadmap, interviewAvg, interviewHistory: history.reverse(),
    applications: apps.slice(0, 6), appCount: apps.length, saved: apps.filter((a) => a.status === "Saved" || a.status === "Interested").length,
    next: next.slice(0, 5),
    updates: TRENDS.slice(0, 4).map((t) => ({ title: t.title, summary: t.summary, source: t.source })),
    updatesReviewed: RADAR_LAST_REVIEWED,
  };
});
