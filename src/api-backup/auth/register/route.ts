import { z } from "zod";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { users } from "@/db/schema";
import { route, ApiError } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { getProfile, notify } from "@/lib/server";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export const POST = route({ public: true }, async (req) => {
  const body = schema.parse(await req.json());
  const hash = await bcrypt.hash(body.password, 10);
  const [existing] = await db.select().from(users).where(eq(users.email, body.email));
  let id: number;
  if (existing) {
    // Roster-imported accounts (no password yet) can be activated by the student.
    if (existing.passwordHash) throw new ApiError(409, "An account with this email already exists.");
    await db.update(users).set({ passwordHash: hash, name: body.name }).where(eq(users.id, existing.id));
    id = existing.id;
  } else {
    // Public registration always creates STUDENT accounts. Officers/admins are provisioned by an admin.
    const [u] = await db.insert(users).values({ email: body.email, name: body.name, passwordHash: hash, role: "STUDENT" }).returning({ id: users.id });
    id = u.id;
    await notify(id, "Welcome to SMVEC AI", "Upload your resume and pick a target company to get your first company-specific ATS report.");
  }
  await getProfile(id);
  await createSession(id);
  return { ok: true };
});
