import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { companies, companyJobDescriptions, companySkillRequirements } from "@/db/schema";
import { route, ApiError } from "@/lib/api";
import { buildProfile, slugify } from "@/lib/companies-data";
import { ROLE_NAMES } from "@/lib/roles";
import { extractSkills } from "@/lib/skills";

export const GET = route({}, async () => {
  const rows = await db.select().from(companies).orderBy(asc(companies.name));
  return { companies: rows, roleNames: ROLE_NAMES };
});

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  industry: z.string().trim().max(80).optional(),
  careersUrl: z.string().trim().url().max(300).optional().or(z.literal("")),
  overview: z.string().trim().max(600).optional(),
  kind: z.enum(["services", "product", "bigtech", "hardware"]).default("product"),
  roles: z.array(z.string().max(60)).max(8).default([]),
  jd: z.string().max(8000).optional(),
});

/** Any company can be added by a student – unverified, clearly flagged as user-added. */
export const POST = route({}, async (req, user) => {
  const b = schema.parse(await req.json());
  const slug = slugify(b.name);
  const [dup] = await db.select({ id: companies.id }).from(companies).where(eq(companies.slug, slug));
  if (dup) throw new ApiError(409, "This company already exists in the directory.");
  const roles = b.roles.length ? b.roles : ["Software Engineer"];
  const focus = b.jd ? extractSkills(b.jd).slice(0, 6) : [];
  const profile = buildProfile({ cat: "User-added", type: b.kind, roles, focus });
  profile.hiringNotes = "User-added company. Requirements are generated from role templates" + (b.jd ? " and the job description you provided" : "") + " — they are NOT verified. Check the official careers page.";
  const [row] = await db.insert(companies).values({
    slug, name: b.name, industry: b.industry || "Not specified", domains: [], careersUrl: b.careersUrl || null,
    overview: b.overview || `${b.name} (added by a user). Verify details on the official website.`, profile, isCustom: true, createdBy: user.id,
  }).returning();
  const reqs = profile.roles.flatMap((r) => r.skills.map((s) => ({ companyId: row.id, role: r.name, skill: s.name, importance: s.w })));
  if (reqs.length) await db.insert(companySkillRequirements).values(reqs);
  if (b.jd) await db.insert(companyJobDescriptions).values({ companyId: row.id, role: roles[0], description: b.jd, source: "user", userId: user.id });
  return { company: row };
});
