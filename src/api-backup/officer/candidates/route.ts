import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { studentProfiles, users, shortlists } from "@/db/schema";
import { gapAnalysis } from "@/lib/analyzer";
import { route } from "@/lib/api";
import { STAFF } from "@/lib/auth";
import { requirementsFor } from "@/lib/server";
import { levelsFromParsed } from "@/lib/analyzer";

/**
 * Candidate filtering for officers. Only students who consented to share (or institution-imported verified records) appear.
 * Resume text is never returned. Protected characteristics are never used or displayed. Results are decision support only.
 */
export const GET = route({ roles: STAFF }, async (req) => {
  const sp = new URL(req.url).searchParams;
  const dept = sp.get("dept");
  const minCgpa = Number(sp.get("minCgpa") || 0);
  const minAts = Number(sp.get("minAts") || 0);
  const skills = (sp.get("skills") || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const q = (sp.get("q") || "").toLowerCase();
  const role = sp.get("role");
  const reqId = Number(sp.get("requirementId") || 0);

  const rows = await db.select({ userId: users.id, name: users.name, isDemo: users.isDemo, p: studentProfiles }).from(studentProfiles).innerJoin(users, eq(users.id, studentProfiles.userId)).where(and(eq(users.role, "STUDENT"), or(eq(studentProfiles.shareWithOfficers, true), eq(studentProfiles.verified, true))));
  const sl = reqId ? await db.select().from(shortlists).where(eq(shortlists.requirementId, reqId)) : [];
  const roleReq = role ? requirementsFor(null, role) : null;

  const out = rows
    .filter((r) => (!dept || r.p.departmentCode === dept) && (r.p.cgpa ?? 0) >= minCgpa && (r.p.atsScore ?? 0) >= minAts && (!q || r.name.toLowerCase().includes(q) || (r.p.regNo ?? "").toLowerCase().includes(q)))
    .filter((r) => skills.every((s) => (r.p.skills ?? []).some((x) => x.level > 0 && x.name.toLowerCase() === s)))
    .map((r) => ({
      userId: r.userId, name: r.name, demo: r.isDemo, regNo: r.p.regNo, dept: r.p.departmentCode, cgpa: r.p.cgpa, ats: r.p.atsScore, gradYear: r.p.graduationYear,
      skills: (r.p.skills ?? []).filter((s) => s.level > 0).map((s) => `${s.name} (${["", "B", "I", "A"][s.level]})`),
      match: roleReq ? gapAnalysis(levelsFromParsed(null, r.p.skills ?? []), roleReq).matchPercent : null,
      shortlist: sl.find((s) => s.studentUserId === r.userId) ?? null,
    }))
    .sort((a, b) => (b.match ?? b.ats ?? 0) - (a.match ?? a.ats ?? 0));
  return { candidates: out, notice: "Filtering is decision support only. No student is automatically rejected — every shortlist decision needs human review." };
});
