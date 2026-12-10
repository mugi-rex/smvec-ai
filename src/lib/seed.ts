import bcrypt from "bcryptjs";
import { count } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  companies, companySkillRequirements, departments, deptReadiness, deptYearStats, jobOpportunities, jobRequirements, jobRoles,
  placementRecords, recruiters, skills, studentProfiles, trainingRecommendations, users, notifications,
} from "@/db/schema";
import { COMPANY_SEEDS, buildProfile, slugify } from "./companies-data";
import { ROLE_TEMPLATES } from "./roles";
import { SKILLS } from "./skills";

export const DEPARTMENTS = [
  { code: "CSE", name: "Computer Science and Engineering" },
  { code: "AIDS", name: "Artificial Intelligence and Data Science" },
  { code: "IT", name: "Information Technology" },
  { code: "ECE", name: "Electronics and Communication Engineering" },
  { code: "EEE", name: "Electrical and Electronics Engineering" },
  { code: "MECH", name: "Mechanical Engineering" },
  { code: "CIVIL", name: "Civil Engineering" },
];
export const YEARS = ["2020-21", "2021-22", "2022-23", "2023-24", "2024-25"];
export const DIMENSIONS = ["Technical Skills", "Aptitude", "Communication", "Resume Quality", "Interview Performance", "Project Readiness", "Company Compatibility"];
export const DEMO_PASSWORD = "Demo@1234";

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function empty(table: PgTable) {
  const [r] = await db.select({ c: count() }).from(table);
  return Number(r.c) === 0;
}

async function seedAll() {
  const r = rng(42);
  const ri = (a: number, b: number) => Math.floor(a + r() * (b - a + 1));

  if (await empty(departments)) await db.insert(departments).values(DEPARTMENTS);
  if (await empty(skills)) {
    await db.insert(skills).values(SKILLS.map((s) => ({ name: s.name, category: s.cat }))).onConflictDoNothing();
    await db.insert(jobRoles).values(ROLE_TEMPLATES.map((t) => ({ name: t.name, description: t.description, skills: t.skills }))).onConflictDoNothing();
  }

  if (await empty(companies)) {
    for (const c of COMPANY_SEEDS) {
      const profile = buildProfile(c);
      const [row] = await db.insert(companies).values({ slug: slugify(c.name), name: c.name, industry: c.industry, domains: c.domains, careersUrl: c.careers, overview: c.overview, profile }).returning({ id: companies.id });
      const reqs = profile.roles.flatMap((role) => role.skills.map((s) => ({ companyId: row.id, role: role.name, skill: s.name, importance: s.w })));
      if (reqs.length) await db.insert(companySkillRequirements).values(reqs);
    }
  }

  // Placement DEMO data (fictional – anonymised company names)
  if (await empty(placementRecords)) {
    const pool: { name: string; role: string; base: number; depts: string[] }[] = [
      { name: "DemoSoft Technologies", role: "Software Developer", base: 4.0, depts: ["CSE", "IT", "AIDS", "ECE"] },
      { name: "Example Infotech", role: "Systems Engineer", base: 3.6, depts: ["CSE", "IT", "ECE", "EEE", "MECH"] },
      { name: "Demo Consulting Group", role: "Business Analyst", base: 4.5, depts: ["CSE", "IT", "AIDS"] },
      { name: "SampleData Analytics", role: "Data Analyst", base: 5.0, depts: ["AIDS", "CSE", "IT"] },
      { name: "DemoCloud Systems", role: "Cloud Engineer", base: 6.0, depts: ["CSE", "IT", "AIDS"] },
      { name: "SampleSaaS Inc", role: "Full Stack Developer", base: 7.5, depts: ["CSE", "IT"] },
      { name: "SampleWorks Digital", role: "Web Developer", base: 3.8, depts: ["CSE", "IT", "AIDS"] },
      { name: "Demo Semiconductors", role: "Software Engineer", base: 6.5, depts: ["ECE", "EEE", "CSE"] },
      { name: "Example Networks", role: "Cybersecurity Analyst", base: 5.5, depts: ["CSE", "IT", "ECE"] },
      { name: "Demo FinTech Labs", role: "Software Engineer", base: 8.0, depts: ["CSE", "AIDS"] },
      { name: "Demo Core Engineering", role: "Software Developer", base: 3.5, depts: ["MECH", "EEE", "CIVIL"] },
      { name: "Example Automotive", role: "Systems Engineer", base: 4.2, depts: ["MECH", "EEE", "ECE"] },
    ];
    type Rec = typeof placementRecords.$inferInsert;
    const recs: Rec[] = [];
    YEARS.forEach((y, yi) => {
      for (const c of pool) {
        if (r() < 0.12) continue;
        const tpl = ROLE_TEMPLATES.find((t) => t.name === c.role) ?? ROLE_TEMPLATES[0];
        const ds = c.depts.filter(() => r() < 0.8);
        if (!ds.length) ds.push(c.depts[0]);
        for (const d of ds) {
          const avg = Math.round((c.base * (1 + 0.05 * yi) * (0.92 + r() * 0.2)) * 10) / 10;
          recs.push({
            company: c.name, role: c.role, academicYear: y, departmentCode: d, eligibleBranches: c.depts.join(", "),
            selected: ri(2, 11 + yi), avgPackage: avg, highestPackage: Math.round(avg * (1.15 + r() * 0.6) * 10) / 10,
            skills: tpl.skills.slice(0, 6).map((s) => s.name), stages: "Aptitude → Technical → HR (DEMO)", info: "DEMO DATA – fictional record for demonstration only.",
            isDemo: true, verified: false,
          });
        }
      }
    });
    const stats: (typeof deptYearStats.$inferInsert)[] = [];
    const base: Record<string, number> = { CSE: 180, AIDS: 120, IT: 100, ECE: 140, EEE: 90, MECH: 100, CIVIL: 60 };
    for (const d of DEPARTMENTS) {
      for (const y of YEARS) {
        const registered = Math.round(base[d.code] * (0.92 + r() * 0.16));
        const eligible = Math.round(registered * (0.82 + r() * 0.1));
        stats.push({ departmentCode: d.code, academicYear: y, registered, eligible, isDemo: true });
        const mine = recs.filter((x) => x.departmentCode === d.code && x.academicYear === y);
        const sum = mine.reduce((a, b) => a + (b.selected ?? 0), 0);
        const cap = Math.round(eligible * (0.45 + r() * 0.35));
        if (sum > cap) for (const m of mine) m.selected = Math.max(1, Math.round(((m.selected ?? 1) * cap) / sum));
      }
    }
    await db.insert(deptYearStats).values(stats);
    await db.insert(placementRecords).values(recs);

    const prof: Record<string, number[]> = {
      CSE: [78, 72, 70, 74, 70, 76, 80], AIDS: [75, 70, 66, 70, 66, 74, 76], IT: [72, 68, 66, 70, 64, 70, 74],
      ECE: [64, 66, 60, 62, 58, 62, 58], EEE: [58, 62, 58, 58, 54, 58, 50], MECH: [52, 60, 56, 56, 52, 54, 42], CIVIL: [50, 58, 54, 54, 50, 52, 38],
    };
    const rd: (typeof deptReadiness.$inferInsert)[] = [];
    ["2022-23", "2023-24", "2024-25"].forEach((y, yi) => {
      for (const d of DEPARTMENTS) DIMENSIONS.forEach((dim, di) => rd.push({ departmentCode: d.code, academicYear: y, dimension: dim, score: Math.min(95, Math.max(25, prof[d.code][di] - 6 + yi * 3 + ri(-3, 3))), isDemo: true }));
    });
    await db.insert(deptReadiness).values(rd);
  }

  if (await empty(jobOpportunities)) {
    const careers = (n: string) => COMPANY_SEEDS.find((c) => c.name === n)?.careers ?? "https://www.google.com/";
    const mk = (title: string, company: string, location: string, mode: string, type: string, role: string, description: string) => ({
      title: `${title} (SAMPLE)`, company, location, mode, type, skills: ROLE_TEMPLATES.find((t) => t.name === role)!.skills.slice(0, 6).map((s) => s.name),
      salary: null, deadline: null, url: careers(company), source: "sample", isSample: true,
      description: `${description} SAMPLE LISTING — a demonstration entry, not a verified vacancy. Salary and deadline are intentionally blank. Check the official careers page for real openings.`,
    });
    await db.insert(jobOpportunities).values([
      mk("Graduate Engineer Trainee", "TCS", "India (multiple)", "onsite", "graduate-trainee", "Software Developer", "Entry-level trainee programme example."),
      mk("Software Engineer – New Grad", "Google", "Bengaluru / Hyderabad", "onsite", "fresher", "Software Engineer", "Early-career software engineering example."),
      mk("Software Development Engineer Intern", "Amazon", "Bengaluru", "hybrid", "internship", "Software Engineer", "Internship example."),
      mk("Data Analyst – Fresher", "Infosys", "Chennai", "onsite", "fresher", "Data Analyst", "Entry-level analytics example."),
      mk("Cloud Support Associate", "Microsoft", "Remote (India)", "remote", "fresher", "Cloud Engineer", "Cloud associate example."),
      mk("Member Technical Staff", "Zoho", "Chennai", "onsite", "fresher", "Software Developer", "Product engineering example."),
      mk("Machine Learning Intern", "NVIDIA", "Remote", "remote", "internship", "AI/ML Engineer", "ML internship example."),
      mk("Associate Software Engineer", "Accenture", "Chennai / Bengaluru", "hybrid", "fresher", "Software Developer", "Associate engineer example."),
      mk("Business Analyst Trainee", "Cognizant", "Chennai", "onsite", "graduate-trainee", "Business Analyst", "Business analyst trainee example."),
      mk("Security Analyst Intern", "Cisco", "Bengaluru", "hybrid", "internship", "Cybersecurity Analyst", "Security internship example."),
      mk("UI/UX Design Intern", "Freshworks", "Chennai", "hybrid", "internship", "UI/UX Designer", "Design internship example."),
      mk("DevOps Engineer – Entry Level", "Persistent Systems", "Pune / Remote", "hybrid", "fresher", "DevOps Engineer", "DevOps entry-level example."),
    ]);
  }

  if (await empty(trainingRecommendations)) {
    await db.insert(trainingRecommendations).values([
      { departmentCode: "ECE", title: "Weekly DSA & coding bootcamp (DEMO)", description: "Weekly DSA sessions with company-oriented coding practice and technical mocks.", focusArea: "Technical Skills", status: "ACTIVE", baselineScore: 58, currentScore: 64, isDemo: true },
      { departmentCode: "MECH", title: "Communication & interview workshop series (DEMO)", description: "Fortnightly mock HR rounds and presentation practice.", focusArea: "Communication", status: "COMPLETED", baselineScore: 50, currentScore: 59, isDemo: true },
      { departmentCode: "EEE", title: "Resume clinic with AI feedback (DEMO)", description: "Resume reviews using the Resume Analyzer plus mentor sign-off.", focusArea: "Resume Quality", status: "PLANNED", baselineScore: 55, currentScore: null, isDemo: true },
    ]);
  }

  if (await empty(recruiters)) {
    const [rec] = await db.insert(recruiters).values({ name: "Demo Recruiter", companyName: "DemoSoft Technologies", email: "recruiter@demosoft.example" }).returning({ id: recruiters.id });
    await db.insert(jobRequirements).values({ recruiterId: rec.id, company: "DemoSoft Technologies", role: "Software Developer", description: "DEMO requirement: entry-level developer with strong Java/Python and SQL.", minCgpa: 6.5, branches: ["CSE", "IT", "AIDS"], skills: ["Java", "Python", "SQL", "DSA"], openings: 10 });
  }

  if (process.env.SEED_DEMO_ACCOUNTS !== "false" && (await empty(users))) {
    const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const [adm, off, stu] = await db.insert(users).values([
      { email: "admin@smvec.demo", name: "Demo Administrator", passwordHash: hash, role: "ADMIN", isDemo: true },
      { email: "officer@smvec.demo", name: "Demo Placement Officer", passwordHash: hash, role: "OFFICER", isDemo: true },
      { email: "student@smvec.demo", name: "Demo Student", passwordHash: hash, role: "STUDENT", isDemo: true },
    ]).returning({ id: users.id });
    await db.insert(studentProfiles).values({ userId: stu.id, departmentCode: "CSE", regNo: "DEMO0001", studyYear: 4, graduationYear: 2026, cgpa: 7.8, targetCompanySlug: "google", targetRole: "Software Engineer", skills: [{ name: "C", level: 2 }, { name: "Python", level: 1 }, { name: "Communication", level: 1 }], consentResume: true });
    await db.insert(notifications).values([
      { userId: stu.id, title: "Welcome to SMVEC AI", body: "Upload your resume to get your first ATS report." },
      { userId: off.id, title: "Demo data active", body: "Placement statistics shown are DEMO DATA. Import verified records from Placement Records." },
      { userId: adm.id, title: "Change demo passwords", body: "Demo accounts are for presentation only. Disable with SEED_DEMO_ACCOUNTS=false." },
    ]);

    const first = ["Arun", "Divya", "Karthik", "Meena", "Surya", "Nithya", "Vignesh", "Priya", "Harish", "Lakshmi", "Dinesh", "Keerthana", "Ganesh", "Swetha", "Bala", "Anitha"];
    const last = ["K", "R", "S", "M", "V", "P"];
    const pickSkills = ["C", "C++", "Java", "Python", "JavaScript", "SQL", "HTML", "CSS", "React", "Node.js", "DSA", "DBMS", "OOP", "Machine Learning", "Excel", "Git", "Communication", "Power BI", "AWS"];
    for (let i = 0; i < first.length; i++) {
      const [u] = await db.insert(users).values({ email: `demo.student${i + 1}@smvec.demo`, name: `${first[i]} ${last[i % last.length]} (demo)`, passwordHash: null, role: "STUDENT", isDemo: true }).returning({ id: users.id });
      const dept = DEPARTMENTS[i % 6].code;
      const sk = [...pickSkills].sort(() => r() - 0.5).slice(0, ri(4, 9)).map((name) => ({ name, level: ri(1, 3) }));
      await db.insert(studentProfiles).values({
        userId: u.id, departmentCode: dept, regNo: `DEMO${String(i + 2).padStart(4, "0")}`, studyYear: 4, graduationYear: 2026,
        cgpa: Math.round((6.4 + r() * 2.8) * 10) / 10, skills: sk, shareWithOfficers: true, consentResume: true, atsScore: ri(42, 88), bio: "DEMO candidate profile.",
      });
    }
  }
}

const g = globalThis as typeof globalThis & { __smvecSeed?: Promise<void> };

export function ensureSeeded(): Promise<void> {
  if (!g.__smvecSeed) {
    g.__smvecSeed = seedAll().catch((e) => {
      console.error("Seed failed", e);
      g.__smvecSeed = undefined;
    });
  }
  return g.__smvecSeed;
}
