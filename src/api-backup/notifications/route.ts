import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { route } from "@/lib/api";

export const GET = route({}, async (_r, user) => ({ items: await db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(15) }));

export const PATCH = route({}, async (_r, user) => {
  await db.update(notifications).set({ read: true }).where(eq(notifications.userId, user.id));
  return { ok: true };
});
