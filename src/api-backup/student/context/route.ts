import { route } from "@/lib/api";
import { getCompany, studentContext } from "@/lib/server";
import { stateFrom } from "@/lib/whatif";
import type { Parsed } from "@/lib/analyzer";

export const GET = route({}, async (_req, user) => {
  const ctx = await studentContext(user.id);
  const company = await getCompany(ctx.profile.targetCompanySlug);
  return {
    hasResume: !!ctx.resume,
    state: stateFrom(ctx.levels, ctx.parsed as unknown as Parsed | null),
    target: { company: company?.slug ?? null, role: ctx.profile.targetRole ?? null },
    resumes: ctx.resumeCount,
  };
});
