import { desc } from "drizzle-orm";
import { db } from "@/db";
import { jobOpportunities } from "@/db/schema";
import { route } from "@/lib/api";

export const GET = route({}, async () => {
  const jobs = await db.select().from(jobOpportunities).orderBy(desc(jobOpportunities.isSample), desc(jobOpportunities.createdAt)).limit(200);
  return { jobs };
});
