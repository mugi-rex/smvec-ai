import { eq } from "drizzle-orm";
import { db } from "@/db";
import { deptReadiness, deptYearStats, placementRecords, trainingRecommendations } from "@/db/schema";
import { route } from "@/lib/api";
import { audit } from "@/lib/server";

/** Remove DEMO data (placement records, cohort stats, readiness scores, demo training) once verified data is in place. */
export const DELETE = route({ roles: ["ADMIN"] }, async (_req, user) => {
  await db.delete(placementRecords).where(eq(placementRecords.isDemo, true));
  await db.delete(deptYearStats).where(eq(deptYearStats.isDemo, true));
  await db.delete(deptReadiness).where(eq(deptReadiness.isDemo, true));
  await db.delete(trainingRecommendations).where(eq(trainingRecommendations.isDemo, true));
  await audit(user, "DEMO_DATA_REMOVED", "All demo placement, cohort, readiness and training data deleted");
  return { ok: true };
});
