import { SKILLS, SKILL_CAT, skillMentions, extractSkills, EMERGING } from "./skills";
import { ROLE_TEMPLATES, roleTemplate } from "./roles";

export type SkillFound = { name: string; cat: string; level: number; mentions: number };
export type Parsed = {
  contact: { email?: string; phone?: string; linkedin?: string; github?: string };
  sectionsPresent: string[];
  sections: Record<string, string>;
  education: string[];
  skills: SkillFound[];
  languages: string[];
  projects: string[];
  internships: string[];
  certifications: string[];
  achievements: string[];
  experience: string[];
  keywords: string[];
  cgpa?: number;
  wordCount: number;
  bulletCount: number;
  metricCount: number;
  actionVerbCount: number;
};

export type Req = {
  company?: string;
  role: string;
  skills: { name: string; w: number }[];
  keywords: string[];
  degrees: string[];
  projects: string[];
  certs: string[];
};

const HEADINGS: [string, RegExp][] = [
  ["summary", /^(professional |career )?(summary|objective|profile|about me)$/],
  ["education", /^(education|academic (background|qualifications?)|educational qualifications?)$/],
  ["skills", /^(technical |key |core )?(skills|competencies|proficiency)( (&|and) tools)?( summary)?$/],
  ["projects", /^(academic |personal |key |major )?projects?( work)?$/],
  ["internships", /^internships?( experience)?$|^industrial (training|visit)s?$/],
  ["experience", /^((work|professional) )?experience$|^employment history$|^work history$/],
  ["certifications", /^(certifications?|licenses?( (&|and) certifications?)?|courses|training( (&|and) certifications?)?)$/],
  ["achievements", /^(achievements?|awards?( (&|and) honou?rs)?|honou?rs|accomplishments|extra[- ]?curricular( activities)?|positions of responsibility)$/],
];

const ACTION_VERBS = "developed built designed implemented created led managed analyzed analysed optimized optimised automated deployed improved reduced increased delivered collaborated engineered integrated launched trained tested architected migrated coordinated presented organized organised achieved".split(" ");

const STOP = new Set("with that this from will have your their they them and the for are you our can has was were been being into about more such than also other which who whom what when where while within across including include required requirements responsibilities role team work working ability skills experience strong good knowledge years year must should able using used use well like etc plus preferred candidate candidates looking join company help make need needs new get one two three any all not but its per via".split(" "));

const clean = (s: string) => s.replace(/^[\s\-–—•●▪◦*·>\u2022\u25CF\u25AA]+/, "").trim();

function items(sec?: string, max = 12): string[] {
  if (!sec) return [];
  return sec
    .split("\n")
    .map(clean)
    .filter((l) => l.length > 5)
    .slice(0, max);
}

export function parseResume(raw: string): Parsed {
  const text = raw.replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n");
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const sections: Record<string, string> = {};
  let cur: string | null = null;
  for (const line of lines) {
    const k = line.toLowerCase().replace(/[:\-–|]+$/g, "").replace(/[^a-z&/ ]/g, "").trim();
    const h = k.length <= 40 ? HEADINGS.find(([, re]) => re.test(k)) : undefined;
    if (h) {
      cur = h[0];
      sections[cur] = sections[cur] ?? "";
      continue;
    }
    if (cur) sections[cur] += line + "\n";
  }

  const mentions = skillMentions(text);
  const projTxt = [sections.projects, sections.experience, sections.internships].filter(Boolean).join("\n");
  const inProj = skillMentions(projTxt);
  const inExp = skillMentions([sections.experience, sections.internships].filter(Boolean).join("\n"));
  const inCert = skillMentions(sections.certifications ?? "");
  const skills: SkillFound[] = Object.entries(mentions)
    .map(([name, m]) => {
      const score = m + (inProj[name] ? 2 : 0) + (inExp[name] ? 3 : 0) + (inCert[name] ? 1 : 0);
      return { name, cat: SKILL_CAT[name] ?? "Other", mentions: m, level: score >= 7 ? 3 : score >= 3 ? 2 : 1 };
    })
    .sort((a, b) => b.level - a.level || b.mentions - a.mentions);

  const email = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0];
  const phone = text.match(/(\+?\d[\d\s-]{8,14}\d)/)?.[0];
  const linkedin = text.match(/linkedin\.com\/[\w\-/%]+/i)?.[0];
  const github = text.match(/github\.com\/[\w\-/]+/i)?.[0];

  let education = items(sections.education, 8);
  if (!education.length) education = lines.filter((l) => /\b(b\.?e|b\.?tech|m\.?tech|bachelor|master|mba|mca|diploma|hsc|sslc|cgpa)\b/i.test(l)).slice(0, 6);

  const projLines = (sections.projects ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  let projects = projLines.filter((l) => !/^[\-–•●▪◦*·\u2022\u25CF\u25AA]/.test(l) && l.length < 110 && l.length > 4);
  if (!projects.length) projects = items(sections.projects, 6);
  projects = projects.slice(0, 8);

  const intern = [
    ...items(sections.internships, 6),
    ...lines.filter((l) => /\bintern(ship)?\b/i.test(l) && l.length < 160).slice(0, 4),
  ];
  const internships = Array.from(new Set(intern.map(clean))).slice(0, 6);

  const cgpaM = text.match(/(?:cgpa|gpa)[^0-9]{0,14}(\d{1,2}(?:\.\d+)?)/i) ?? text.match(/(\d\.\d{1,2})\s*\/\s*10/);
  const cgpa = cgpaM ? Number(cgpaM[1]) : undefined;

  const lower = text.toLowerCase();
  const actionVerbCount = ACTION_VERBS.filter((v) => new RegExp(`\\b${v}\\b`).test(lower)).length;
  const metricCount = (text.match(/\b\d+(\.\d+)?\s?(%|x\b|k\b|\+)|\b\d{2,}\s+(users|students|records|requests|clients|customers|downloads|rows)/gi) ?? []).length;
  const bulletCount = (raw.match(/^[\s]*[•●▪◦\-–*·\u2022]\s?\S/gm) ?? []).length;

  return {
    contact: { email, phone, linkedin, github },
    sectionsPresent: Object.keys(sections).filter((k) => (sections[k] ?? "").trim().length > 0),
    sections: Object.fromEntries(Object.entries(sections).map(([k, v]) => [k, v.slice(0, 2500)])),
    education,
    skills,
    languages: skills.filter((s) => s.cat === "Language").map((s) => s.name),
    projects,
    internships,
    certifications: items(sections.certifications, 8),
    achievements: items(sections.achievements, 8),
    experience: items(sections.experience, 8),
    keywords: skills.map((s) => s.name).slice(0, 25),
    cgpa,
    wordCount: text.split(/\s+/).filter(Boolean).length,
    bulletCount,
    metricCount,
    actionVerbCount,
  };
}

export function levelsFromParsed(p: Parsed | null | undefined, manual: { name: string; level: number }[] = []): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of p?.skills ?? []) out[s.name] = s.level;
  for (const m of manual) out[m.name] = m.level > 0 ? m.level : (out[m.name] ?? 0);
  for (const m of manual) if (m.level === 0) delete out[m.name];
  return out;
}

export function jdKeywords(jd: string, n = 12): string[] {
  const freq: Record<string, number> = {};
  for (const w of jd.toLowerCase().match(/[a-z][a-z+#.\-]{3,}/g) ?? []) {
    const t = w.replace(/[.\-]+$/, "");
    if (STOP.has(t) || t.length < 4) continue;
    freq[t] = (freq[t] ?? 0) + 1;
  }
  return Object.entries(freq)
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([w]) => w);
}

/** Merge a role's baseline requirements with a pasted/verified job description. */
export function resolveRequirements(
  role: { name: string; skills: { name: string; w: number }[]; keywords: string[] },
  jd?: string | null,
  company?: string,
): Req {
  const tpl = roleTemplate(role.name);
  const skills = role.skills.map((s) => ({ ...s }));
  let keywords = [...role.keywords];
  if (jd && jd.trim().length > 40) {
    for (const name of extractSkills(jd)) {
      const ex = skills.find((s) => s.name === name);
      if (ex) ex.w = Math.min(3, ex.w + 1);
      else skills.push({ name, w: 2 });
    }
    keywords = Array.from(new Set([...jdKeywords(jd), ...keywords]));
  }
  return { company, role: role.name, skills, keywords, degrees: tpl.degrees, projects: tpl.projects, certs: tpl.certs };
}

export type GapItem = { name: string; cat: string; w: number; have: number; need: number; status: "strong" | "weak" | "missing" };

export function gapAnalysis(levels: Record<string, number>, req: Pick<Req, "skills" | "role">) {
  const items: GapItem[] = req.skills.map((s) => {
    const have = levels[s.name] ?? 0;
    const need = s.w >= 3 ? 2 : 1;
    return { name: s.name, cat: SKILL_CAT[s.name] ?? "Other", w: s.w, have, need, status: have >= need ? "strong" : have > 0 ? "weak" : "missing" };
  });
  const total = items.reduce((a, b) => a + b.w, 0) || 1;
  const got = items.reduce((a, b) => a + b.w * Math.min(b.have / b.need, 1), 0);
  const emergingList = EMERGING[req.role] ?? EMERGING.default;
  return {
    matchPercent: Math.round((got / total) * 100),
    items: items.sort((a, b) => b.w - a.w),
    strong: items.filter((i) => i.status === "strong"),
    weak: items.filter((i) => i.status === "weak"),
    missing: items.filter((i) => i.status === "missing"),
    priority: items.filter((i) => i.status !== "strong").sort((a, b) => b.w - a.w || a.have - b.have).slice(0, 6),
    emerging: emergingList.filter((e) => !levels[e]),
  };
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export function bestFitRoles(levels: Record<string, number>) {
  return ROLE_TEMPLATES.map((r) => ({ role: r.name, match: gapAnalysis(levels, { skills: r.skills, role: r.name }).matchPercent })).sort((a, b) => b.match - a.match);
}

export function analyzeGeneric(p: Parsed) {
  const levels = levelsFromParsed(p);
  const fits = bestFitRoles(levels);
  const tpl = roleTemplate(fits[0].role);
  const lower = Object.values(p.sections).join(" ").toLowerCase() + " " + p.skills.map((s) => s.name.toLowerCase()).join(" ");
  const kwHit = tpl.keywords.filter((k) => lower.includes(k));
  const present = new Set(p.sectionsPresent);

  const structure = clamp(
    (p.contact.email ? 10 : 0) + (p.contact.phone ? 8 : 0) + (present.has("education") ? 15 : 0) + (present.has("skills") ? 15 : 0) + (present.has("projects") ? 15 : 0) +
      (present.has("experience") || present.has("internships") ? 10 : 0) + (present.has("summary") ? 7 : 0) + (present.has("certifications") ? 5 : 0) + (present.has("achievements") ? 5 : 0) + (p.contact.linkedin || p.contact.github ? 5 : 0) + (present.size >= 6 ? 5 : 0),
  );
  const keywords = clamp(p.skills.length * 4 + p.actionVerbCount * 3 + (kwHit.length / tpl.keywords.length) * 35);
  const skills = clamp(15 + p.skills.length * 5 + new Set(p.skills.map((s) => s.cat)).size * 6 + p.skills.filter((s) => s.level >= 2).length * 3);
  const formatting = clamp(
    (p.wordCount >= 300 && p.wordCount <= 900 ? 40 : p.wordCount >= 180 ? 25 : 10) + (p.bulletCount >= 8 ? 20 : p.bulletCount >= 3 ? 12 : 0) + Math.min(20, p.metricCount * 7) + (p.contact.email && p.contact.phone ? 10 : 5) + (p.actionVerbCount >= 5 ? 10 : 4),
  );
  const projTech = Object.keys(skillMentions(p.sections.projects ?? "")).length;
  const projects = clamp((p.projects.length === 0 ? 0 : p.projects.length === 1 ? 40 : p.projects.length === 2 ? 65 : 85) + (projTech >= 3 ? 10 : 0) + (p.metricCount > 0 ? 5 : 0));
  const eduTxt = p.education.join(" ");
  const education = clamp((/\b(b\.?e|b\.?tech|bachelor|m\.?tech|master|mca|mba|b\.?sc|m\.?sc)\b/i.test(eduTxt) ? 50 : p.education.length ? 30 : 0) + (p.cgpa ? 20 + (p.cgpa >= 7.5 ? 10 : 0) : 0) + (/college|university|institute|engineering/i.test(eduTxt) ? 20 : 0));
  const expN = p.internships.length + p.experience.length;
  const experience = clamp((expN === 0 ? 25 : expN === 1 ? 62 : 80) + (p.metricCount > 2 && expN > 0 ? 10 : 0) + (p.certifications.length ? 5 : 0));

  const dimensions = { structure, keywords, skills, formatting, projects, education, experience };
  const overall = clamp(structure * 0.15 + keywords * 0.15 + skills * 0.2 + formatting * 0.15 + projects * 0.15 + education * 0.1 + experience * 0.1);

  const labels: Record<string, string> = { structure: "Resume structure", keywords: "Keyword relevance", skills: "Skill relevance", formatting: "Formatting & readability", projects: "Project relevance", education: "Education & qualifications", experience: "Experience relevance" };
  const strong = Object.entries(dimensions).filter(([, v]) => v >= 70).map(([k, v]) => ({ section: labels[k], score: v, note: "Reads well to automated screening and human reviewers." }));
  const weak = Object.entries(dimensions).filter(([, v]) => v < 60).map(([k, v]) => ({ section: labels[k], score: v, note: weakNote(k) }));

  const formattingTips: string[] = [];
  if (p.wordCount < 250) formattingTips.push("Resume looks short (" + p.wordCount + " words). Aim for 300–700 words on one page for freshers.");
  if (p.wordCount > 900) formattingTips.push("Resume is long (" + p.wordCount + " words). Trim to the most relevant 1–2 pages.");
  if (p.bulletCount < 6) formattingTips.push("Use bullet points (3–5 per project/role) that start with strong action verbs.");
  if (p.metricCount < 2) formattingTips.push("Quantify impact (e.g., 'reduced load time by 30%', 'handled 500+ records').");
  if (!p.contact.email || !p.contact.phone) formattingTips.push("Include a professional email and phone number at the top.");
  if (!p.contact.linkedin && !p.contact.github) formattingTips.push("Add LinkedIn and GitHub links so recruiters can verify your work.");
  formattingTips.push("Use a single-column layout, standard headings (Education, Skills, Projects) and avoid tables/images that ATS parsers may skip.");

  const recs: string[] = [];
  if (!present.has("summary")) recs.push("Add a 2–3 line professional summary tailored to your target role.");
  if (!present.has("projects") || p.projects.length < 2) recs.push("Add at least 2–3 relevant projects with technologies used, your contribution and measurable outcome.");
  if (!present.has("certifications")) recs.push("List relevant certifications or completed courses (e.g., " + tpl.certs[0] + ").");
  if (p.internships.length === 0) recs.push("Add internships, in-plant training, open-source or freelance work — even short ones add credibility.");
  if (p.skills.length < 8) recs.push("Expand the skills section with grouped, truthful skills (Languages, Frameworks, Databases, Tools).");
  if (kwHit.length < tpl.keywords.length / 2) recs.push(`Weave role keywords naturally into bullets (for ${tpl.name}: ${tpl.keywords.slice(0, 5).join(", ")}).`);
  if (!p.achievements.length) recs.push("Add achievements: hackathons, coding contests, awards or leadership roles.");
  if (recs.length < 3) recs.push("Tailor the resume for each application by mirroring the job description's keywords where truthful.");

  const top = p.skills.slice(0, 3).map((s) => s.name);
  const degree = (eduTxt.match(/\b(B\.?E\.?|B\.?Tech|M\.?Tech|MCA|MBA|B\.?Sc|M\.?Sc)\b/i)?.[0] ?? "engineering").trim();
  const summarySuggestion = `Motivated ${degree} graduate with hands-on experience in ${top.length ? top.join(", ") : "[your top 3 skills]"}${p.projects.length ? ` and ${p.projects.length} project${p.projects.length > 1 ? "s" : ""}` : ""}. Seeking a ${tpl.name} role where I can apply problem-solving skills, learn quickly and deliver measurable impact. [Edit to reflect your real experience.]`;

  return {
    kind: "generic" as const,
    overall,
    dimensions,
    labels,
    keywordMatchPercent: Math.round((kwHit.length / tpl.keywords.length) * 100),
    referenceRole: tpl.name,
    missingKeywords: tpl.keywords.filter((k) => !kwHit.includes(k)),
    matchedKeywords: kwHit,
    strong,
    weak,
    formattingSuggestions: formattingTips,
    recommendations: recs,
    summarySuggestion,
    bestFitRoles: fits.slice(0, 4),
    disclaimer: ATS_DISCLAIMER,
  };
}

function weakNote(k: string): string {
  const m: Record<string, string> = {
    structure: "Missing standard sections or contact details — use clear headings.",
    keywords: "Few role-relevant keywords/action verbs detected.",
    skills: "Limited or ungrouped technical skills detected.",
    formatting: "Length, bullets or quantified results could be improved.",
    projects: "Few or thinly-described projects — add tech stack and outcomes.",
    education: "Degree, institution or CGPA not clearly detected.",
    experience: "No internships/experience detected — add training, open-source or freelance work.",
  };
  return m[k] ?? "";
}

export const ATS_DISCLAIMER =
  "ATS scores are estimates produced by SMVEC AI's own heuristic analysis. Different employers use different screening systems, and this tool does not reproduce any company's proprietary ATS algorithm. Use it as decision support, not as a prediction of hiring outcomes.";

export function analyzeForTarget(p: Parsed, resumeText: string, req: Req, jd?: string | null) {
  const generic = analyzeGeneric(p);
  const levels = levelsFromParsed(p);
  const gap = gapAnalysis(levels, req);
  const lower = resumeText.toLowerCase();
  const kwHit = req.keywords.filter((k) => lower.includes(k.toLowerCase()));
  const keywordMatch = req.keywords.length ? Math.round((kwHit.length / req.keywords.length) * 100) : 0;

  const projTxt = (p.sections.projects ?? "") + " " + p.projects.join(" ");
  const reqNames = req.skills.map((s) => s.name);
  const projSkills = Object.keys(skillMentions(projTxt)).filter((s) => reqNames.includes(s));
  const projectScore = clamp((p.projects.length ? 30 : 0) + Math.min(70, (projSkills.length / Math.max(4, reqNames.length * 0.4)) * 70));
  const relevantProjects = p.projects.filter((pr) => Object.keys(skillMentions(pr)).some((s) => reqNames.includes(s)));

  const eduTxt = p.education.join(" ");
  const hasDegree = /\b(b\.?e|b\.?tech|bachelor|m\.?tech|master|mca|mba|b\.?sc|m\.?sc)\b/i.test(eduTxt);
  const eduScore = clamp((hasDegree ? 60 : p.education.length ? 35 : 10) + (p.cgpa ? (p.cgpa >= 7 ? 30 : 15) : 0) + (/computer|information|artificial|data|electronics|electrical|software|cse|ece|it\b/i.test(eduTxt) ? 10 : 0));
  const eduNote = hasDegree
    ? `Degree detected. Typical qualifications for ${req.role}: ${req.degrees.join("; ")}.${p.cgpa ? ` CGPA detected: ${p.cgpa}.` : " CGPA not detected — add it if it is 6.5+/10 or as required by the posting."}`
    : "Could not detect a degree clearly. Add degree, branch, college and CGPA/percentage.";

  const expN = p.internships.length + p.experience.length;
  const expScore = clamp(expN === 0 ? 25 : expN === 1 ? 60 : 82);
  const expGaps: string[] = [];
  if (expN === 0) expGaps.push("No internship or work experience detected. For fresher roles, internships, open-source or freelance work help substantially.");
  if (p.metricCount < 2) expGaps.push("Experience/project bullets lack quantified results.");
  if (!p.certifications.length) expGaps.push(`No certifications detected — consider ${req.certs[0] ?? "a relevant certification"}.`);

  const compat = clamp(0.45 * gap.matchPercent + 0.2 * keywordMatch + 0.15 * projectScore + 0.1 * eduScore + 0.1 * expScore);
  const overall = clamp(compat * 0.8 + generic.overall * 0.2);

  const label = req.company ? `${req.company} – ${req.role}` : req.role;
  const explanation: string[] = [];
  explanation.push(`Skill coverage: ${gap.strong.length} of ${gap.items.length} requirements for ${label} are met at the expected level (${gap.matchPercent}% weighted coverage).`);
  if (gap.missing.length) explanation.push(`Highest-impact missing skills: ${gap.missing.slice(0, 4).map((m) => m.name).join(", ")}.`);
  if (gap.weak.length) explanation.push(`Skills present but shallow: ${gap.weak.slice(0, 4).map((m) => m.name).join(", ")} — show deeper usage in projects.`);
  explanation.push(`Keywords: ${kwHit.length}/${req.keywords.length} role/JD keywords found in the resume (${keywordMatch}%).`);
  explanation.push(`Projects: ${relevantProjects.length} of ${p.projects.length} project(s) mention skills this role needs.`);
  explanation.push(overall >= 75 ? "Overall this resume is a strong fit for this role based on the available text." : overall >= 55 ? "This resume is a partial fit; closing the listed gaps should raise compatibility meaningfully." : "This resume currently shows significant gaps for this role; follow the roadmap to close them.");

  return {
    kind: "company" as const,
    company: req.company ?? null,
    role: req.role,
    compatibility: overall,
    overall,
    skillCoverage: gap.matchPercent,
    keywordMatchPercent: keywordMatch,
    matchedKeywords: kwHit,
    missingKeywords: req.keywords.filter((k) => !kwHit.includes(k)).slice(0, 15),
    matching: gap.strong.map((i) => ({ name: i.name, level: i.have })),
    weakSkills: gap.weak.map((i) => ({ name: i.name, level: i.have, need: i.need })),
    missingSkills: gap.missing.map((i) => ({ name: i.name, w: i.w })),
    education: { score: eduScore, note: eduNote },
    projectRelevance: { score: projectScore, relevantProjects, note: relevantProjects.length ? "Some projects already demonstrate required skills." : "No existing project clearly demonstrates the required skills." },
    experience: { score: expScore, gaps: expGaps },
    recommendedProjects: req.projects.slice(0, 3),
    recommendedCerts: req.certs.slice(0, 2),
    suggestions: [
      ...(gap.missing.length ? [`Learn and demonstrate: ${gap.missing.slice(0, 3).map((m) => m.name).join(", ")} (add to Skills only once you can discuss them in an interview).`] : []),
      ...generic.recommendations.slice(0, 3),
      ...(jd ? ["Mirror the exact terminology of the job description where truthful."] : ["Paste a job description for a sharper, JD-specific analysis."]),
    ],
    explanation,
    generic: { overall: generic.overall, dimensions: generic.dimensions },
    summarySuggestion: generic.summarySuggestion.replace(/Seeking a [^.]+ role/, `Seeking a ${req.role} role${req.company ? " at " + req.company : ""}`),
    jdUsed: !!(jd && jd.trim().length > 40),
    disclaimer: ATS_DISCLAIMER,
    labels: generic.labels,
    dimensions: generic.dimensions,
  };
}

export { SKILLS };
