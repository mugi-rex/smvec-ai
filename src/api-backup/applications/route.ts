import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { jobApplications, jobOpportunities } from "@/db/schema";
import { route, ApiError } from "@/lib/api";
import { STATUSES } from "@/lib/constants";


async function list(userId: number) {
  const rows = await db.select({ id: jobApplications.id, status: jobApplications.status, notes: jobApplications.notes, updatedAt: jobApplications.updatedAt, job: jobOpportunities }).from(jobApplications).innerJoin(jobOpportunities, eq(jobOpportunities.id, jobApplications.jobId)).where(eq(jobApplications.userId, userId)).orderBy(desc(jobApplications.updatedAt));
  return { applications: rows, statuses: STATUSES };
}

export const GET = route({}, async (_r, user) => list(user.id));

const jobSchema = z.object({ externalId: z.string().max(80).optional(), title: z.string().trim().min(2).max(160), company: z.string().trim().min(1).max(100), url: z.string().trim().url().max(500), location: z.string().max(100).optional(), mode: z.string().max(20).optional(), type: z.string().max(30).optional(), salary: z.string().max(100).nullable().optional(), skills: z.array(z.string().max(40)).max(10).optional(), source: z.string().max(40).optional() });
const post = z.object({ jobId: z.number().int().optional(), job: jobSchema.optional(), status: z.enum(STATUSES).default("Saved") });

export const POST = route({}, async (req, user) => {
  const b = post.parse(await req.json());
  let jobId = b.jobId;
  if (!jobId) {
    if (!b.job) throw new ApiError(400, "Provide a job.");
    const ext = b.job.externalId ?? `manual-${user.id}-${Date.now()}`;
    await db.insert(jobOpportunities).values({ externalId: ext, title: b.job.title, company: b.job.company, url: b.job.url, location: b.job.location ?? "Not specified", mode: b.job.mode ?? "onsite", type: b.job.type ?? "fresher", salary: b.job.salary ?? null, skills: b.job.skills ?? [], source: b.job.source ?? "manual", isSample: false }).onConflictDoNothing();
    const [j] = await db.select({ id: jobOpportunities.id }).from(jobOpportunities).where(eq(jobOpportunities.externalId, ext));
    jobId = j.id;
  }
  await db.insert(jobApplications).values({ userId: user.id, jobId, status: b.status }).onConflictDoUpdate({ target: [jobApplications.userId, jobApplications.jobId], set: { status: b.status, updatedAt: new Date() } });
  return list(user.id);
});

export const PATCH = route({}, async (req, user) => {
  const b = z.object({ id: z.number().int(), status: z.enum(STATUSES).optional(), notes: z.string().max(1000).optional() }).parse(await req.json());
  const { id, ...set } = b;
  await db.update(jobApplications).set({ ...set, updatedAt: new Date() }).where(and(eq(jobApplications.id, id), eq(jobApplications.userId, user.id)));
  return list(user.id);
});

export const DELETE = route({}, async (req, user) => {
  const id = Number(new URL(req.url).searchParams.get("id"));
  await db.delete(jobApplications).where(and(eq(jobApplications.id, id), eq(jobApplications.userId, user.id)));
  return list(user.id);
});
