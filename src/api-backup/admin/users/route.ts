import { z } from "zod";
import bcrypt from "bcryptjs";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { route, ApiError } from "@/lib/api";
import { audit } from "@/lib/server";

const A = ["ADMIN" as const];

export const GET = route({ roles: A }, async () => ({ users: await db.select({ id: users.id, name: users.name, email: users.email, role: users.role, isDemo: users.isDemo, active: users.passwordHash, createdAt: users.createdAt }).from(users).orderBy(desc(users.createdAt)).limit(300).then((r) => r.map((u) => ({ ...u, active: !!u.active }))) }));

export const POST = route({ roles: A }, async (req, user) => {
  const b = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().toLowerCase().email(), password: z.string().min(8).max(100), role: z.enum(["STUDENT", "OFFICER", "ADMIN"]) }).parse(await req.json());
  const [dup] = await db.select({ id: users.id }).from(users).where(eq(users.email, b.email));
  if (dup) throw new ApiError(409, "Email already in use.");
  await db.insert(users).values({ name: b.name, email: b.email, role: b.role, passwordHash: await bcrypt.hash(b.password, 10) });
  await audit(user, "USER_CREATED", `${b.email} as ${b.role}`);
  return { ok: true };
});

export const PATCH = route({ roles: A }, async (req, user) => {
  const b = z.object({ id: z.number().int(), role: z.enum(["STUDENT", "OFFICER", "ADMIN"]) }).parse(await req.json());
  if (b.id === user.id) throw new ApiError(400, "You cannot change your own role.");
  await db.update(users).set({ role: b.role }).where(eq(users.id, b.id));
  await audit(user, "ROLE_CHANGED", `user #${b.id} → ${b.role}`);
  return { ok: true };
});

export const DELETE = route({ roles: A }, async (req, user) => {
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (id === user.id) throw new ApiError(400, "You cannot delete your own account here.");
  await db.delete(users).where(eq(users.id, id));
  await audit(user, "USER_DELETED", `#${id}`);
  return { ok: true };
});
