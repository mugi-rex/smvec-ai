import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { departments, deptYearStats, placementRecords } from "@/db/schema";
import { route, ApiError } from "@/lib/api";
import { STAFF } from "@/lib/auth";
import { audit } from "@/lib/server";

export const GET = route({}, async () => {
  const [records, stats, depts] = await Promise.all([
    db.select().from(placementRecords).orderBy(desc(placementRecords.academicYear), placementRecords.company),
    db.select().from(deptYearStats),
    db.select().from(departments),
  ]);
  return { records, stats, departments: depts };
});

const schema = z.object({
  company: z.string().trim().min(2).max(100),
  role: z.string().trim().min(2).max(100),
  academicYear: z.string().regex(/^\d{4}-\d{2}$/, "Use format 2024-25"),
  departmentCode: z.string().trim().min(2).max(10),
  eligibleBranches: z.string().max(200).optional().nullable(),
  selected: z.number().int().min(0).max(5000),
  avgPackage: z.number().min(0).max(500).nullable().optional(),
  highestPackage: z.number().min(0).max(500).nullable().optional(),
  skills: z.array(z.string().max(40)).max(20).default([]),
  stages: z.string().max(300).optional().nullable(),
  info: z.string().max(500).optional().nullable(),
});

export const POST = route({ roles: STAFF }, async (req, user) => {
  const b = schema.parse(await req.json());
  const [row] = await db.insert(placementRecords).values({ ...b, isDemo: false, verified: true, createdBy: user.id }).returning();
  await audit(user, "PLACEMENT_RECORD_ADDED", `${b.company} / ${b.role} / ${b.academicYear} / ${b.departmentCode}`);
  return { record: row };
});

export const PUT = route({ roles: STAFF }, async (req, user) => {
  const { id, ...b } = schema.extend({ id: z.number().int() }).parse(await req.json());
  const [row] = await db.update(placementRecords).set({ ...b, isDemo: false, verified: true }).where(eq(placementRecords.id, id)).returning();
  if (!row) throw new ApiError(404, "Record not found");
  await audit(user, "PLACEMENT_RECORD_UPDATED", `#${id} ${b.company}`);
  return { record: row };
});

export const DELETE = route({ roles: STAFF }, async (req, user) => {
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!id) throw new ApiError(400, "Missing id");
  await db.delete(placementRecords).where(eq(placementRecords.id, id));
  await audit(user, "PLACEMENT_RECORD_DELETED", `#${id}`);
  return { ok: true };
});
