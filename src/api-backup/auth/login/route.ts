import { z } from "zod";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { users } from "@/db/schema";
import { route, ApiError } from "@/lib/api";
import { createSession } from "@/lib/auth";

const schema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) });
const attempts = new Map<string, { n: number; t: number }>();

export const POST = route({ public: true }, async (req) => {
  const { email, password } = schema.parse(await req.json());
  const rec = attempts.get(email);
  if (rec && Date.now() - rec.t < 15 * 60_000 && rec.n >= 10) throw new ApiError(429, "Too many attempts. Please try again in a few minutes.");
  const [u] = await db.select().from(users).where(eq(users.email, email));
  const ok = u?.passwordHash ? await bcrypt.compare(password, u.passwordHash) : false;
  if (!ok) {
    attempts.set(email, { n: (rec && Date.now() - rec.t < 15 * 60_000 ? rec.n : 0) + 1, t: rec?.t ?? Date.now() });
    throw new ApiError(401, u && !u.passwordHash ? "This account has not been activated yet. Please register with the same email to set a password." : "Invalid email or password.");
  }
  attempts.delete(email);
  await createSession(u.id);
  return { ok: true, role: u.role };
});
