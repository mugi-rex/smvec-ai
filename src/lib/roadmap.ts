import { gapAnalysis, type Req } from "./analyzer";
import { SKILL_CAT } from "./skills";

export type RoadmapItem = { week: number; title: string; category: string };
export type RoadmapPhase = { title: string; weeks: string; goal: string; items: RoadmapItem[] };
export type RoadmapData = {
  totalWeeks: number;
  phases: RoadmapPhase[];
  languages: string[];
  technicalSubjects: string[];
  summary: string;
  adaptedTo: { company?: string; role: string; missing: string[]; weak: string[]; jd: boolean };
};

const spread = (n: number, start: number, span: number) => (i: number) => start + Math.min(span - 1, Math.floor((i * span) / Math.max(1, n)));

export function generateRoadmap(opts: {
  req: Req;
  levels: Record<string, number>;
  process?: string[];
  topics?: string[];
  jd?: boolean;
}): RoadmapData {
  const { req, levels } = opts;
  const gap = gapAnalysis(levels, req);
  const todo = [...gap.missing, ...gap.weak].sort((a, b) => b.w - a.w);
  const foundation = todo.filter((t) => t.cat === "Language" || t.cat === "CS Fundamentals");
  const core = todo.filter((t) => !foundation.includes(t));
  const totalWeeks = Math.max(8, Math.min(24, Math.round(8 + gap.missing.length * 1.5 + gap.weak.length * 0.5)));
  const w1 = Math.max(2, Math.round(totalWeeks * 0.25));
  const w2 = Math.max(2, Math.round(totalWeeks * 0.3));
  const w3 = Math.max(2, Math.round(totalWeeks * 0.2));
  const w5 = Math.max(2, Math.round(totalWeeks * 0.15));
  const w4 = Math.max(1, totalWeeks - w1 - w2 - w3 - w5);
  const label = req.company ? `${req.company} ${req.role}` : req.role;

  const p1: RoadmapItem[] = [];
  foundation.slice(0, 6).forEach((t) => p1.push({ week: 0, title: `${t.status === "missing" ? "Learn" : "Strengthen"} ${t.name} fundamentals — finish a structured course and solve 10 practice problems`, category: t.cat }));
  if (req.skills.some((s) => s.name === "DSA")) p1.push({ week: 0, title: "Daily habit: solve 2 DSA problems (arrays, strings, hashing) and record the pattern used", category: "Practice" });
  if (!p1.length) p1.push({ week: 0, title: "Revise core programming and CS fundamentals; fill any gaps found in a self-test", category: "Foundations" });
  let f = spread(p1.length, 1, w1);
  p1.forEach((x, i) => (x.week = f(i)));

  const p2: RoadmapItem[] = core.slice(0, 6).map((t) => ({ week: 0, title: `${t.status === "missing" ? "Learn" : "Deepen"} ${t.name} (priority ${t.w >= 3 ? "high" : "medium"}) — guided tutorial + a small hands-on exercise`, category: t.cat }));
  if (!p2.length) p2.push({ week: 0, title: `Go deeper on ${req.skills[0]?.name ?? "your core stack"}: read documentation and build an advanced feature`, category: "Technical" });
  p2.push({ week: 0, title: `Review a real ${label} job description and map each requirement to your evidence`, category: "Research" });
  f = spread(p2.length, 1 + w1, w2);
  p2.forEach((x, i) => (x.week = f(i)));

  const p3: RoadmapItem[] = req.projects.slice(0, 3).map((t) => ({ week: 0, title: `Project: ${t}`, category: "Project" }));
  p3.push({ week: 0, title: "Portfolio: publish projects on GitHub with README, screenshots and a live demo link", category: "Portfolio" });
  p3.push({ week: 0, title: `Certification: plan and complete ${req.certs[0] ?? "a relevant certification"}`, category: "Certification" });
  p3.push({ week: 0, title: "Update resume with new projects/skills and re-run the company ATS analysis", category: "Resume" });
  f = spread(p3.length, 1 + w1 + w2, w3);
  p3.forEach((x, i) => (x.week = f(i)));

  const p4: RoadmapItem[] = [
    { week: 0, title: "Aptitude: 30 minutes/day of quantitative + logical reasoning; take one timed mock test", category: "Aptitude" },
    { week: 0, title: "Communication: record a 2-minute self-introduction and a project explanation; refine and re-record", category: "Communication" },
    { week: 0, title: "Practice email writing, group discussion topics and structured (STAR) storytelling", category: "Communication" },
  ];
  f = spread(p4.length, 1 + w1 + w2 + w3, w4);
  p4.forEach((x, i) => (x.week = f(i)));

  const p5: RoadmapItem[] = [];
  (opts.process ?? []).slice(0, 4).forEach((st) => p5.push({ week: 0, title: `Prepare for stage: ${st}`, category: "Company process" }));
  (opts.topics ?? []).slice(0, 3).forEach((t) => p5.push({ week: 0, title: `Practice topic: ${t}`, category: "Interview" }));
  p5.push({ week: 0, title: "Complete 3 AI mock interviews for this company and role; review feedback reports", category: "Mock interview" });
  p5.push({ week: 0, title: `Apply via the official ${req.company ?? "company"} careers page / referral and track it in the Application Tracker`, category: "Application" });
  f = spread(p5.length, 1 + w1 + w2 + w3 + w4, w5);
  p5.forEach((x, i) => (x.week = f(i)));

  const phases: RoadmapPhase[] = [
    { title: "Phase 1 · Foundations", weeks: `Weeks 1–${w1}`, goal: "Programming languages and CS fundamentals", items: p1 },
    { title: "Phase 2 · Core technical skills", weeks: `Weeks ${w1 + 1}–${w1 + w2}`, goal: `Skills most demanded for ${label}`, items: p2 },
    { title: "Phase 3 · Projects, portfolio & certification", weeks: `Weeks ${w1 + w2 + 1}–${w1 + w2 + w3}`, goal: "Turn skills into verifiable evidence", items: p3 },
    { title: "Phase 4 · Aptitude & communication", weeks: `Weeks ${w1 + w2 + w3 + 1}–${w1 + w2 + w3 + w4}`, goal: "Clear screening tests and communicate clearly", items: p4 },
    { title: "Phase 5 · Interview preparation & applications", weeks: `Weeks ${w1 + w2 + w3 + w4 + 1}–${totalWeeks}`, goal: `Prepare for ${req.company ?? "target"} recruitment stages`, items: p5 },
  ];

  return {
    totalWeeks,
    phases,
    languages: req.skills.filter((s) => SKILL_CAT[s.name] === "Language").map((s) => s.name),
    technicalSubjects: req.skills.filter((s) => ["CS Fundamentals", "Data", "AI/ML", "Cloud & DevOps", "Web", "Security"].includes(SKILL_CAT[s.name])).map((s) => s.name).slice(0, 10),
    summary: `Personalised ${totalWeeks}-week plan for ${label}, built from your current skill levels (${gap.matchPercent}% match today).${opts.jd ? " Adapted using the job description provided." : ""}`,
    adaptedTo: { company: req.company, role: req.role, missing: gap.missing.map((m) => m.name), weak: gap.weak.map((m) => m.name), jd: !!opts.jd },
  };
}
