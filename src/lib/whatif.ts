import { gapAnalysis, bestFitRoles, type Parsed, type Req } from "./analyzer";

export type SimState = { levels: Record<string, number>; projects: number; internships: number; certs: number; portfolio: boolean; comm: number };

export const IMPROVEMENTS: { id: string; label: string; desc: string }[] = [
  { id: "sql", label: "Learn SQL", desc: "Reach intermediate SQL" },
  { id: "dsa", label: "Improve DSA", desc: "Raise DSA and problem solving by a level" },
  { id: "pyproject", label: "Complete a Python project", desc: "Python +1 and one more project" },
  { id: "projects2", label: "Complete two relevant projects", desc: "Two projects using the top missing skills" },
  { id: "portfolio", label: "Build a portfolio", desc: "GitHub portfolio with live demos" },
  { id: "internship", label: "Complete an internship", desc: "Hands-on experience across core skills" },
  { id: "comm", label: "Improve communication", desc: "Reach advanced communication" },
  { id: "cert", label: "Complete a relevant certification", desc: "Certificate + one priority skill" },
  { id: "aws", label: "Learn cloud basics (AWS)", desc: "Reach intermediate AWS" },
  { id: "ml", label: "Learn Machine Learning basics", desc: "Reach intermediate ML + Python" },
];

const bump = (l: Record<string, number>, k: string, to: number) => {
  l[k] = Math.max(l[k] ?? 0, to);
};
const inc = (l: Record<string, number>, k: string, by = 1, min = 1) => {
  l[k] = Math.min(3, Math.max(min, (l[k] ?? 0) + by));
};

export function stateFrom(levels: Record<string, number>, p?: Parsed | null): SimState {
  return {
    levels: { ...levels },
    projects: p?.projects.length ?? 0,
    internships: p?.internships.length ?? 0,
    certs: p?.certifications.length ?? 0,
    portfolio: !!p?.contact.github,
    comm: levels["Communication"] ?? 1,
  };
}

export function applyImprovements(base: SimState, ids: string[], req: Pick<Req, "skills" | "role">): SimState {
  const s: SimState = { ...base, levels: { ...base.levels } };
  const L = s.levels;
  const needs = gapAnalysis(L, req).priority;
  for (const id of ids) {
    if (id === "sql") bump(L, "SQL", 2);
    if (id === "dsa") {
      inc(L, "DSA", 1, 2);
      inc(L, "Problem Solving", 1, 2);
    }
    if (id === "pyproject") {
      inc(L, "Python", 1, 2);
      s.projects += 1;
    }
    if (id === "projects2") {
      s.projects += 2;
      needs.slice(0, 2).forEach((n) => inc(L, n.name));
    }
    if (id === "portfolio") {
      s.portfolio = true;
      bump(L, "Git", 2);
    }
    if (id === "internship") {
      s.internships += 1;
      req.skills.slice(0, 3).forEach((n) => inc(L, n.name));
    }
    if (id === "comm") {
      bump(L, "Communication", 3);
      s.comm = 3;
    }
    if (id === "cert") {
      s.certs += 1;
      needs[0] && inc(L, needs[0].name);
    }
    if (id === "aws") bump(L, "AWS", 2);
    if (id === "ml") {
      bump(L, "Machine Learning", 2);
      bump(L, "Python", 2);
    }
  }
  return s;
}

export function readiness(s: SimState, req: Pick<Req, "skills" | "role">) {
  const skill = gapAnalysis(s.levels, req).matchPercent;
  const index = Math.round(
    0.6 * skill + 0.12 * (Math.min(s.projects, 3) / 3) * 100 + 0.1 * (Math.min(s.internships, 2) / 2) * 100 + 0.08 * (Math.min(s.comm, 3) / 3) * 100 + 0.05 * (Math.min(s.certs, 2) / 2) * 100 + 0.05 * (s.portfolio ? 100 : 0),
  );
  return { skill, index };
}

export function simulate(base: SimState, ids: string[], req: Pick<Req, "skills" | "role">) {
  const after = applyImprovements(base, ids, req);
  const b = readiness(base, req);
  const a = readiness(after, req);
  const roleBefore = bestFitRoles(base.levels);
  const roleAfter = bestFitRoles(after.levels);
  const newRoles = roleAfter.filter((r) => r.match >= 55 && (roleBefore.find((x) => x.role === r.role)?.match ?? 0) < 55);
  const skillChanges = req.skills
    .map((sk) => ({ name: sk.name, w: sk.w, before: base.levels[sk.name] ?? 0, after: after.levels[sk.name] ?? 0 }))
    .filter((x) => x.before !== x.after);
  const next = gapAnalysis(after.levels, req).priority.slice(0, 3).map((p) => `Work on ${p.name} (${p.status})`);
  return { before: b, after: a, roleAfter: roleAfter.slice(0, 5), roleBefore, newRoles, skillChanges, next, afterState: after };
}
