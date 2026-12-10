import { z } from "zod";
import { asc, desc, eq, and } from "drizzle-orm";
import { db } from "@/db";
import { roadmapMilestones, roadmaps } from "@/db/schema";
import { route, ApiError } from "@/lib/api";
import { generateRoadmap, type RoadmapData } from "@/lib/roadmap";
import { getCompany, notify, requirementsFor, studentContext } from "@/lib/server";

const dayKey = (d: Date) => d.toISOString().slice(0, 10);

async function load(userId: number) {
  const [rm] = await db.select().from(roadmaps).where(and(eq(roadmaps.userId, userId), eq(roadmaps.active, true))).orderBy(desc(roadmaps.createdAt)).limit(1);
  if (!rm) return { roadmap: null };
  const ms = await db.select().from(roadmapMilestones).where(eq(roadmapMilestones.roadmapId, rm.id)).orderBy(asc(roadmapMilestones.week), asc(roadmapMilestones.id));
  const done = ms.filter((m) => m.done);
  const days = new Set(done.filter((m) => m.doneAt).map((m) => dayKey(m.doneAt as Date)));
  let streak = 0;
  const cur = new Date();
  if (!days.has(dayKey(cur))) cur.setUTCDate(cur.getUTCDate() - 1);
  while (days.has(dayKey(cur))) { streak++; cur.setUTCDate(cur.getUTCDate() - 1); }
  const weekAgo = Date.now() - 7 * 86400000;
  const next = ms.find((m) => !m.done) ?? null;
  return {
    roadmap: { id: rm.id, title: rm.title, role: rm.role, careerPath: rm.careerPath, companySlug: rm.companySlug, createdAt: rm.createdAt, data: rm.data as unknown as RoadmapData },
    milestones: ms,
    stats: { total: ms.length, done: done.length, percent: ms.length ? Math.round((done.length / ms.length) * 100) : 0, streak, doneThisWeek: done.filter((m) => m.doneAt && (m.doneAt as Date).getTime() > weekAgo).length, next },
  };
}

export const GET = route({}, async (_req, user) => load(user.id));

const gen = z.object({ companySlug: z.string().nullable().optional(), role: z.string().trim().min(2).max(80), jd: z.string().max(10000).optional() });

export const POST = route({}, async (req, user) => {
  const b = gen.parse(await req.json());
  const ctx = await studentContext(user.id);
  const company = await getCompany(b.companySlug);
  const r = requirementsFor(company, b.role, b.jd);
  const data = generateRoadmap({ req: r, levels: ctx.levels, process: company?.profile.process, topics: company?.profile.topics, jd: !!b.jd });
  await db.update(roadmaps).set({ active: false }).where(eq(roadmaps.userId, user.id));
  const title = `${company ? company.name + " · " : ""}${r.role} roadmap`;
  const [rm] = await db.insert(roadmaps).values({ userId: user.id, title, careerPath: r.role, companySlug: company?.slug ?? null, role: r.role, data: data as unknown as Record<string, unknown> }).returning({ id: roadmaps.id });
  const rows = data.phases.flatMap((p, pi) => p.items.map((it) => ({ roadmapId: rm.id, phase: pi, week: it.week, title: it.title, category: it.category })));
  await db.insert(roadmapMilestones).values(rows);
  await notify(user.id, "Roadmap created", `Your ${data.totalWeeks}-week plan for ${title} is ready.`);
  return load(user.id);
});

export const PATCH = route({}, async (req, user) => {
  const b = z.object({ milestoneId: z.number().int(), done: z.boolean() }).parse(await req.json());
  const [m] = await db.select({ id: roadmapMilestones.id, uid: roadmaps.userId }).from(roadmapMilestones).innerJoin(roadmaps, eq(roadmaps.id, roadmapMilestones.roadmapId)).where(eq(roadmapMilestones.id, b.milestoneId));
  if (!m || m.uid !== user.id) throw new ApiError(404, "Milestone not found");
  await db.update(roadmapMilestones).set({ done: b.done, doneAt: b.done ? new Date() : null }).where(eq(roadmapMilestones.id, b.milestoneId));
  return load(user.id);
});
