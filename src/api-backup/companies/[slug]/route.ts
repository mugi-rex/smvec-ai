import { desc, eq, ilike } from "drizzle-orm";
import { db } from "@/db";
import { companyJobDescriptions, jobOpportunities } from "@/db/schema";
import { route, ApiError } from "@/lib/api";
import { getCompany } from "@/lib/server";

export const GET = route({}, async (_req, _user, ctx) => {
  const company = await getCompany(ctx.params.slug);
  if (!company) throw new ApiError(404, "Company not found");
  const jobs = await db.select().from(jobOpportunities).where(ilike(jobOpportunities.company, company.name)).orderBy(desc(jobOpportunities.createdAt)).limit(10);
  const jds = await db.select().from(companyJobDescriptions).where(eq(companyJobDescriptions.companyId, company.id)).orderBy(desc(companyJobDescriptions.createdAt)).limit(5);
  return { company, jobs, jds };
});
