import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { jobRequirements, recruiters, shortlists, users } from "@/db/schema";
import { route, ApiError } from "@/lib/api";
import { STAFF } from "@/lib/auth";
import { audit, notify } from "@/lib/server";

export const GET = route({ roles: STAFF }, async () => {
  const [reqs, recs, sl] = await Promise.all([
    db.select().from(jobRequirements).orderBy(desc(jobRequirements.createdAt)),
    db.select().from(recruiters).orderBy(desc(recruiters.createdAt)),
    db.select({ id: shortlists.id, requirementId: shortlists.requirementId, status: shortlists.status, note: shortlists.note, userId: users.id, name: users.name }).from(shortlists).innerJoin(users, eq(users.id, shortlists.studentUserId)),
  ]);
  return { requirements: reqs, recruiters: recs, shortlists: sl };
});

const create = z.object({
  recruiterId: z.number().int().nullable().optional(),
  company: z.string().trim().min(2).max(100), role: z.string().trim().min(2).max(100), description: z.string().max(3000).optional(),
  minCgpa: z.number().min(0).max(10).nullable().optional(), branches: z.array(z.string().max(10)).max(10).default([]), skills: z.array(z.string().max(40)).max(20).default([]), openings: z.number().int().min(0).max(5000).nullable().optional(),
});

export const POST = route({ roles: STAFF }, async (req, user) => {
  const b = create.parse(await req.json());
  const [row] = await db.insert(jobRequirements).values({ ...b, createdBy: user.id }).returning();
  await audit(user, "REQUIREMENT_CREATED", `${b.company} – ${b.role}`);
  return { requirement: row };
});

export const PATCH = route({ roles: STAFF }, async (req, user) => {
  const b = z.object({ id: z.number().int(), status: z.enum(["OPEN", "CLOSED"]) }).parse(await req.json());
  await db.update(jobRequirements).set({ status: b.status }).where(eq(jobRequirements.id, b.id));
  await audit(user, "REQUIREMENT_STATUS", `#${b.id} → ${b.status}`);
  return { ok: true };
});

export const DELETE = route({ roles: STAFF }, async (req, user) => {
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!id) throw new ApiError(400, "Missing id");
  await db.delete(jobRequirements).where(eq(jobRequirements.id, id));
  await audit(user, "REQUIREMENT_DELETED", `#${id}`);
  return { ok: true };
});

/** Shortlisting: always a human decision, recorded with the deciding officer. */
export const PUT = route({ roles: STAFF }, async (req, user) => {
  const b = z.object({ requirementId: z.number().int(), studentUserId: z.number().int(), status: z.enum(["Shortlisted", "On hold", "Not shortlisted", "Removed"]), note: z.string().max(300).optional() }).parse(await req.json());
  if (b.status === "Removed") {
    await db.delete(shortlists).where(eq(shortlists.requirementId, b.requirementId));
    return { ok: true };
  }
  await db.insert(shortlists).values({ ...b, decidedBy: user.id }).onConflictDoUpdate({ target: [shortlists.requirementId, shortlists.studentUserId], set: { status: b.status, note: b.note, decidedBy: user.id } });
  const [r] = await db.select().from(jobRequirements).where(eq(jobRequirements.id, b.requirementId));
  if (b.status === "Shortlisted" && r) await notify(b.studentUserId, "You were shortlisted", `A placement officer shortlisted you for ${r.role} at ${r.company}. This is subject to further review by the recruiter.`);
  await audit(user, "SHORTLIST", `req #${b.requirementId} student #${b.studentUserId} → ${b.status}`);
  return { ok: true };
});
