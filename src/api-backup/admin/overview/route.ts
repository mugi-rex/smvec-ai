import { count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { adminRecords, companies, mockInterviews, placementRecords, recruiters, resumes, users, jobRequirements } from "@/db/schema";
import { route } from "@/lib/api";
import { llmConfigured } from "@/lib/llm";

export const GET = route({ roles: ["ADMIN"] }, async () => {
  const c = async (t: Parameters<typeof db.select>[0] extends never ? never : typeof users | typeof resumes | typeof companies | typeof mockInterviews | typeof recruiters | typeof jobRequirements | typeof placementRecords) => Number((await db.select({ n: count() }).from(t))[0].n);
  const [students, staff] = await Promise.all([db.select({ n: count() }).from(users).where(eq(users.role, "STUDENT")), db.select({ n: count() }).from(users).where(eq(users.role, "OFFICER"))]);
  const demoRecs = await db.select({ n: count() }).from(placementRecords).where(eq(placementRecords.isDemo, true));
  const audit = await db.select().from(adminRecords).orderBy(desc(adminRecords.createdAt)).limit(25);
  return {
    counts: { students: Number(students[0].n), officers: Number(staff[0].n), resumes: await c(resumes), companies: await c(companies), interviews: await c(mockInterviews), recruiters: await c(recruiters), requirements: await c(jobRequirements), placementRecords: await c(placementRecords), demoRecords: Number(demoRecs[0].n) },
    ai: { configured: llmConfigured(), model: process.env.OPENAI_MODEL || "gpt-4o-mini" },
    audit,
  };
});
