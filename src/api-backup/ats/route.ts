import { z } from "zod";
import { and, desc, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { companyJobDescriptions, resumeReports, studentProfiles } from "@/db/schema";
import { route, ApiError } from "@/lib/api";
import { analyzeForTarget, type Parsed } from "@/lib/analyzer";
import { fetchJobPage, getCompany, requirementsFor, studentContext } from "@/lib/server";
import { desc as d } from "drizzle-orm";

const schema = z.object({
  resumeId: z.number().int().optional(),
  companySlug: z.string().max(80).nullable().optional(),
  role: z.string().trim().min(2).max(80),
  jd: z.string().max(10000).optional(),
  jobUrl: z.string().max(400).optional(),
  hiringType: z.enum(["Fresher", "Experienced"]).default("Fresher"),
  year: z.number().int().min(2024).max(2035).optional(),
});

export const GET = route({}, async (_req, user) => {
  const rows = await db.select({ id: resumeReports.id, resumeId: resumeReports.resumeId, companySlug: resumeReports.companySlug, role: resumeReports.role, overall: resumeReports.overall, createdAt: resumeReports.createdAt }).from(resumeReports).where(and(eq(resumeReports.userId, user.id), isNotNull(resumeReports.companySlug))).orderBy(desc(resumeReports.createdAt)).limit(30);
  return { reports: rows };
});

export const POST = route({}, async (req, user) => {
  const b = schema.parse(await req.json());
  const ctx = await studentContext(user.id, b.resumeId);
  if (!ctx.resume || !ctx.parsed) throw new ApiError(400, "Upload a resume first in the Resume Analyzer.");
  const company = await getCompany(b.companySlug);
  if (b.companySlug && !company) throw new ApiError(404, "Company not found");

  let jd = b.jd?.trim() || "";
  let jdSource = jd ? "pasted" : "none";
  if (!jd && b.jobUrl) {
    const t = await fetchJobPage(b.jobUrl);
    if (t) { jd = t; jdSource = "url"; }
  }
  if (!jd && company) {
    const [stored] = await db.select().from(companyJobDescriptions).where(eq(companyJobDescriptions.companyId, company.id)).orderBy(d(companyJobDescriptions.createdAt)).limit(1);
    if (stored) { jd = stored.description; jdSource = "saved user-provided JD"; }
  }
  const req2 = requirementsFor(company, b.role, jd);
  const report = {
    ...analyzeForTarget(ctx.parsed as unknown as Parsed, ctx.resume.text, req2, jd),
    meta: { hiringType: b.hiringType, year: b.year ?? null, jdSource, jobUrl: b.jobUrl ?? null, urlNote: b.jobUrl && jdSource !== "url" ? "The job URL could not be read automatically (many careers sites render with JavaScript or block bots). Paste the job description for a sharper analysis." : null, resumeLabel: ctx.resume.label, companyName: company?.name ?? null },
  };
  if (jd && company && jdSource === "pasted") await db.insert(companyJobDescriptions).values({ companyId: company.id, role: b.role, description: jd.slice(0, 10000), source: "user", userId: user.id });
  const [row] = await db.insert(resumeReports).values({ resumeId: ctx.resume.id, userId: user.id, companySlug: company?.slug ?? "general", role: b.role, jobDescription: jd.slice(0, 10000) || null, overall: report.overall, report: report as unknown as Record<string, unknown> }).returning({ id: resumeReports.id });
  await db.update(studentProfiles).set({ atsScore: report.generic.overall, updatedAt: new Date() }).where(eq(studentProfiles.userId, user.id));
  return { id: row.id, report };
});
