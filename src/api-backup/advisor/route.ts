import { db } from "@/db";
import { departments, deptReadiness, deptYearStats, placementRecords } from "@/db/schema";
import { route } from "@/lib/api";
import { STAFF } from "@/lib/auth";
import { callLLM, llmConfigured } from "@/lib/llm";
import { DIMENSIONS } from "@/lib/seed";

const RECS: Record<string, string[]> = {
  "Technical Skills": ["Weekly DSA training sessions", "Inter-department coding competitions", "Company-oriented coding practice sets", "Technical mock interviews with faculty/alumni", "Department-wise progress monitoring dashboard"],
  Aptitude: ["Weekly aptitude test series", "Timed mocks mirroring company assessment patterns", "Peer-led quantitative reasoning workshops"],
  Communication: ["Spoken English and presentation labs", "Group-discussion clubs", "Mock HR rounds with feedback"],
  "Resume Quality": ["Resume clinics using the Resume Analyzer", "Mentor review cycle before recruitment drives", "Project documentation workshops"],
  "Interview Performance": ["Fortnightly AI + mentor mock interviews", "Alumni interview panels", "Track interview scores per student over time"],
  "Project Readiness": ["Capstone mentorship with industry problem statements", "GitHub portfolio reviews", "Hackathon participation support"],
  "Company Compatibility": ["Map curriculum electives to target company skills", "Industry certifications aligned to target roles", "Broaden recruiter outreach and off-campus awareness for this department"],
};

const TECH_ROLES = ["Software Engineer", "Software Developer", "Full Stack Developer", "Web Developer", "Data Analyst", "Data Scientist", "AI/ML Engineer", "Cloud Engineer", "DevOps Engineer", "Cybersecurity Analyst"];
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export const GET = route({ roles: STAFF }, async (req) => {
  const sp = new URL(req.url).searchParams;
  const year = sp.get("year") || "all";
  const role = sp.get("role") || "all";
  const [depts, rd, stats, recs] = await Promise.all([db.select().from(departments), db.select().from(deptReadiness), db.select().from(deptYearStats), db.select().from(placementRecords)]);
  const years = Array.from(new Set(rd.map((r) => r.academicYear))).sort();
  const demo = rd.some((r) => r.isDemo);

  const adj = (dept: string, dim: string) => {
    if (role === "all") return 0;
    let a = (hash(role + dept + dim) % 9) - 4;
    if (dim === "Company Compatibility") a += TECH_ROLES.includes(role) ? (["CSE", "AIDS", "IT"].includes(dept) ? 6 : dept === "ECE" ? 0 : -8) : 0;
    return a;
  };
  const heat = depts.map((d) => {
    const scores: Record<string, number> = {};
    for (const dim of DIMENSIONS) {
      const rows = rd.filter((r) => r.departmentCode === d.code && r.dimension === dim && (year === "all" || r.academicYear === year));
      const base = rows.length ? rows.reduce((a, b) => a + b.score, 0) / rows.length : 0;
      scores[dim] = rows.length ? Math.max(0, Math.min(100, Math.round(base + adj(d.code, dim)))) : 0;
    }
    const vals = Object.values(scores);
    return { code: d.code, name: d.name, scores, avg: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) };
  });

  const priorities = DIMENSIONS.map((dim) => {
    const vals = heat.map((h) => h.scores[dim]);
    return { dimension: dim, avg: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length), deptsBelow60: heat.filter((h) => h.scores[dim] < 60).map((h) => h.code) };
  }).sort((a, b) => a.avg - b.avg);

  const funnel = depts.map((d) => {
    const s = stats.filter((x) => x.departmentCode === d.code && (year === "all" || x.academicYear === year));
    const registered = s.reduce((a, b) => a + b.registered, 0);
    const eligible = s.reduce((a, b) => a + b.eligible, 0);
    const placed = recs.filter((r) => r.departmentCode === d.code && (year === "all" || r.academicYear === year)).reduce((a, b) => a + b.selected, 0);
    const eligRate = registered ? Math.round((eligible / registered) * 100) : 0;
    const placeRate = eligible ? Math.round((placed / eligible) * 100) : 0;
    const weakest = [...Object.entries(heat.find((h) => h.code === d.code)!.scores)].sort((a, b) => a[1] - b[1])[0];
    const bottleneck = !registered ? "No data for this selection" : placeRate < 55 ? `Eligible → placed conversion is low (${placeRate}%); weakest area: ${weakest[0]}` : eligRate < 85 ? `Only ${eligRate}% of registered students are eligible — review eligibility blockers (arrears/attendance)` : "No major bottleneck detected";
    return { code: d.code, registered, eligible, placed, eligRate, placeRate, bottleneck };
  });

  const weakAreas = priorities.slice(0, 3);
  const recommendations = weakAreas.map((p) => ({ area: p.dimension, avg: p.avg, depts: p.deptsBelow60, actions: RECS[p.dimension] }));
  const sem = Array.from({ length: 8 }, (_, i) => {
    const f = (dim: string) => Math.round((priorities.find((p) => p.dimension === dim)?.avg ?? 60) - (7 - i) * 2.2 + ((hash(dim + i) % 5) - 2));
    return { semester: `Sem ${i + 1}`, Technical: f("Technical Skills"), Aptitude: f("Aptitude"), Communication: f("Communication") };
  });

  const summary = { year, role, priorities: priorities.slice(0, 4), funnel: funnel.map((f) => ({ d: f.code, placeRate: f.placeRate, bottleneck: f.bottleneck })) };
  const narrative = llmConfigured()
    ? await callLLM([{ role: "system", content: "You advise a college placement cell. Using ONLY the provided aggregated numbers, write a concise (max 150 words) action plan with 4 bullet points. Never rank individual students." }, { role: "user", content: JSON.stringify(summary) }], 400)
    : null;

  return { heat, dims: DIMENSIONS, years, priorities, funnel, recommendations, semesters: sem, narrative, mode: narrative ? "llm" : "demo", demo, filters: { year, role }, roles: TECH_ROLES.concat(["Business Analyst", "UI/UX Designer"]) };
});
