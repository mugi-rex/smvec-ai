import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { trainingRecommendations } from "@/db/schema";
import { route, ApiError } from "@/lib/api";
import { STAFF } from "@/lib/auth";
import { audit } from "@/lib/server";

export const GET = route({ roles: STAFF }, async () => ({ items: await db.select().from(trainingRecommendations).orderBy(desc(trainingRecommendations.createdAt)) }));

const create = z.object({ departmentCode: z.string().min(2).max(10), title: z.string().trim().min(3).max(120), description: z.string().trim().min(3).max(500), focusArea: z.string().max(60), baselineScore: z.number().int().min(0).max(100).nullable().optional() });

export const POST = route({ roles: STAFF }, async (req, user) => {
  const b = create.parse(await req.json());
  const [row] = await db.insert(trainingRecommendations).values({ ...b, status: "PLANNED", createdBy: user.id }).returning();
  await audit(user, "TRAINING_CREATED", `${b.departmentCode}: ${b.title}`);
  return { item: row };
});

export const PATCH = route({ roles: STAFF }, async (req, user) => {
  const b = z.object({ id: z.number().int(), status: z.enum(["PLANNED", "ACTIVE", "COMPLETED"]).optional(), currentScore: z.number().int().min(0).max(100).nullable().optional() }).parse(await req.json());
  const { id, ...set } = b;
  const [row] = await db.update(trainingRecommendations).set(set).where(eq(trainingRecommendations.id, id)).returning();
  if (!row) throw new ApiError(404, "Not found");
  await audit(user, "TRAINING_UPDATED", `#${id} ${JSON.stringify(set)}`);
  return { item: row };
});

export const DELETE = route({ roles: STAFF }, async (req, user) => {
  const id = Number(new URL(req.url).searchParams.get("id"));
  await db.delete(trainingRecommendations).where(eq(trainingRecommendations.id, id));
  await audit(user, "TRAINING_DELETED", `#${id}`);
  return { ok: true };
});
