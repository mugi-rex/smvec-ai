import { and, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { route } from "@/lib/api";
import { llmConfigured } from "@/lib/llm";

export const GET = route({}, async (_req, user) => {
  const [n] = await db.select({ c: count() }).from(notifications).where(and(eq(notifications.userId, user.id), eq(notifications.read, false)));
  return { user, unread: Number(n.c), aiMode: llmConfigured() ? "llm" : "demo" };
});
