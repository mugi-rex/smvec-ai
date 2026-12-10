import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { recruiters } from "@/db/schema";
import { route } from "@/lib/api";
import { STAFF } from "@/lib/auth";
import { audit } from "@/lib/server";

export const POST = route({ roles: STAFF }, async (req, user) => {
  const b = z.object({ name: z.string().trim().min(2).max(80), companyName: z.string().trim().min(2).max(100), email: z.string().trim().email() }).parse(await req.json());
  const [row] = await db.insert(recruiters).values(b).returning();
  await audit(user, "RECRUITER_ADDED", `${b.name} (${b.companyName})`);
  return { recruiter: row };
});

export const PATCH = route({ roles: STAFF }, async (req, user) => {
  const b = z.object({ id: z.number().int(), status: z.enum(["ACTIVE", "SUSPENDED"]) }).parse(await req.json());
  await db.update(recruiters).set({ status: b.status }).where(eq(recruiters.id, b.id));
  await audit(user, "RECRUITER_STATUS", `#${b.id} → ${b.status}`);
  return { ok: true };
});

export const DELETE = route({ roles: STAFF }, async (req, user) => {
  const id = Number(new URL(req.url).searchParams.get("id"));
  await db.delete(recruiters).where(eq(recruiters.id, id));
  await audit(user, "RECRUITER_DELETED", `#${id}`);
  return { ok: true };
});
