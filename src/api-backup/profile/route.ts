import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { departments, notifications, resumes, studentProfiles, users, mockInterviews, roadmaps, jobApplications } from "@/db/schema";
import { route } from "@/lib/api";
import { destroySession } from "@/lib/auth";
import { getProfile } from "@/lib/server";

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  departmentCode: z.string().max(10).nullable().optional(),
  regNo: z.string().max(30).nullable().optional(),
  studyYear: z.number().int().min(1).max(5).nullable().optional(),
  graduationYear: z.number().int().min(2020).max(2040).nullable().optional(),
  cgpa: z.number().min(0).max(10).nullable().optional(),
  targetCompanySlug: z.string().max(80).nullable().optional(),
  targetRole: z.string().max(80).nullable().optional(),
  bio: z.string().max(500).nullable().optional(),
  consentResume: z.boolean().optional(),
  shareWithOfficers: z.boolean().optional(),
  skills: z.array(z.object({ name: z.string().trim().min(1).max(40), level: z.number().int().min(0).max(3) })).max(60).optional(),
});

export const GET = route({}, async (_req, user) => {
  const profile = await getProfile(user.id);
  const depts = await db.select().from(departments);
  return { user, profile, departments: depts };
});

export const PUT = route({}, async (req, user) => {
  const { name, ...rest } = schema.parse(await req.json());
  await getProfile(user.id);
  if (name) await db.update(users).set({ name }).where(eq(users.id, user.id));
  if (Object.keys(rest).length) await db.update(studentProfiles).set({ ...rest, updatedAt: new Date() }).where(eq(studentProfiles.userId, user.id));
  return { profile: await getProfile(user.id) };
});

/** Data deletion: ?scope=resumes | account | activity */
export const DELETE = route({}, async (req, user) => {
  const scope = new URL(req.url).searchParams.get("scope");
  if (scope === "resumes") {
    await db.delete(resumes).where(eq(resumes.userId, user.id));
    await db.update(studentProfiles).set({ atsScore: null }).where(eq(studentProfiles.userId, user.id));
  } else if (scope === "activity") {
    await db.delete(mockInterviews).where(eq(mockInterviews.userId, user.id));
    await db.delete(roadmaps).where(eq(roadmaps.userId, user.id));
    await db.delete(jobApplications).where(eq(jobApplications.userId, user.id));
    await db.delete(notifications).where(eq(notifications.userId, user.id));
  } else if (scope === "account") {
    await db.delete(users).where(eq(users.id, user.id));
    await destroySession();
  } else {
    return Response.json({ error: "Unknown scope" }, { status: 400 });
  }
  return { ok: true };
});
