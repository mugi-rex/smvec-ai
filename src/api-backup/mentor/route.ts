import { z } from "zod";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { companies, resumeReports } from "@/db/schema";
import { route } from "@/lib/api";
import { gapAnalysis } from "@/lib/analyzer";
import { callLLM, llmConfigured } from "@/lib/llm";
import { ROLE_TEMPLATES, roleTemplate } from "@/lib/roles";
import { requirementsFor, studentContext } from "@/lib/server";

const schema = z.object({ messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(3000) })).min(1).max(20) });
const ALIASES: Record<string, string> = { "data analyst": "Data Analyst", "data scientist": "Data Scientist", "ml engineer": "AI/ML Engineer", "ai engineer": "AI/ML Engineer", "machine learning": "AI/ML Engineer", "web developer": "Web Developer", "full stack": "Full Stack Developer", "cloud": "Cloud Engineer", "devops": "DevOps Engineer", "cyber": "Cybersecurity Analyst", "business analyst": "Business Analyst", "ui/ux": "UI/UX Designer", "ux": "UI/UX Designer", "software engineer": "Software Engineer", "software developer": "Software Developer", "developer": "Software Developer" };

export const POST = route({}, async (request, user) => {
  const { messages } = schema.parse(await request.json());
  const q = messages[messages.length - 1].content.toLowerCase();
  const ctx = await studentContext(user.id);
  const all = await db.select().from(companies);
  const company = all.find((c) => new RegExp(`\\b${c.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(q)) ?? all.find((c) => c.slug === ctx.profile.targetCompanySlug && /\b(my target|my company|there)\b/.test(q)) ?? null;
  const roleKey = Object.keys(ALIASES).find((k) => q.includes(k));
  const role = roleKey ? ALIASES[roleKey] : ctx.profile.targetRole || "Software Engineer";
  const target = company ?? all.find((c) => c.slug === ctx.profile.targetCompanySlug) ?? null;
  const req = requirementsFor(company, role);
  const gap = gapAnalysis(ctx.levels, req);
  const haveData = !!ctx.resume || (ctx.profile.skills ?? []).length > 0;

  const contextSummary = `Student: ${user.name}. Dept: ${ctx.profile.departmentCode ?? "n/a"}. Target: ${target?.name ?? "none"} / ${ctx.profile.targetRole ?? "none"}. Resume ATS: ${ctx.profile.atsScore ?? "n/a"}. Skills: ${Object.entries(ctx.levels).map(([k, v]) => `${k}:${v}`).join(", ") || "none"}. Top gaps for ${role}: ${gap.priority.map((p) => p.name).join(", ")}.`;

  if (llmConfigured()) {
    const out = await callLLM([{ role: "system", content: `You are SMVEC AI Career Mentor for engineering students in India. Be practical and concise. Never guarantee placement or claim insider/leaked company information; label guidance as general preparation advice. Context (use only if relevant): ${contextSummary}` }, ...messages.slice(-8)], 600);
    if (out) return { reply: out, mode: "llm" };
  }

  let reply: string;
  if (company && /prepare|get placed|how|process|interview|crack|what should/.test(q)) {
    const p = company.profile;
    const g = gapAnalysis(ctx.levels, requirementsFor(company, ctx.profile.targetRole || p.roles[0]?.name || "Software Engineer"));
    reply = `Here is general preparation guidance for ${company.name} (AI-generated suggestions, not insider information):\n\n• Typical stages (publicly reported, may change): ${p.process.join(" → ")}\n• Focus topics: ${p.topics.slice(0, 5).join("; ")}\n• Common programming languages: ${p.programming.join(", ")}\n${haveData ? `• Your current match for this company: ${g.matchPercent}%. Top gaps: ${g.priority.slice(0, 3).map((x) => x.name).join(", ") || "none"}.\n` : ""}\nNext steps: run a company ATS analysis (ATS Analysis), then generate a roadmap (Career Roadmap) and practise with AI Mock Interview. Always confirm requirements on ${company.careersUrl ?? "the official careers page"}.`;
  } else if (/match|which compan|suit/.test(q)) {
    if (!haveData) reply = "Upload your resume (or add skills in My Profile) and I can rank companies by how well your skills match their roles.";
    else {
      const ranked = all.map((c) => ({ c, best: c.profile.roles.map((r) => ({ r: r.name, m: gapAnalysis(ctx.levels, requirementsFor(c, r.name)).matchPercent })).sort((a, b) => b.m - a.m)[0] })).filter((x) => x.best).sort((a, b) => b.best.m - a.best.m).slice(0, 5);
      reply = `Based on your current skills, your strongest matches are (illustrative estimates, not hiring predictions):\n${ranked.map((x, i) => `${i + 1}. ${x.c.name} — ${x.best.r}: ${x.best.m}%`).join("\n")}\n\nOpen Company Intelligence to see requirements and close the gaps.`;
    }
  } else if (/resume|ats|cv/.test(q)) {
    const [rep] = await db.select().from(resumeReports).where(and(eq(resumeReports.userId, user.id), isNull(resumeReports.companySlug))).orderBy(desc(resumeReports.createdAt)).limit(1);
    const r = rep?.report as { overall?: number; recommendations?: string[]; weak?: { section: string }[] } | undefined;
    reply = r ? `Your latest estimated ATS score is ${r.overall}/100 (an estimate — employers use different systems).\n${r.weak?.length ? "Weak areas: " + r.weak.map((w) => w.section).join(", ") + ".\n" : ""}Top actions:\n${(r.recommendations ?? []).slice(0, 4).map((x) => "• " + x).join("\n")}` : "Upload your resume in Resume Analyzer to get a personalised report. General tips: single-column layout, standard headings, quantified bullet points, relevant keywords, and links to GitHub/LinkedIn.";
  } else if (/project/.test(q)) {
    const t = roleTemplate(role);
    reply = `Project ideas for a ${t.name}:\n${t.projects.map((p) => "• " + p).join("\n")}\n\nDocument each on GitHub with a README, screenshots and measurable results.`;
  } else if (/off.?campus/.test(q)) {
    reply = "Off-campus preparation tips:\n• Build a strong GitHub + LinkedIn presence\n• Apply through official careers pages and referrals\n• Track every application in the Application Tracker\n• Tailor your resume per role using Company-specific ATS Analysis\n• Prepare with AI Mock Interviews\nOpen Off-Campus Opportunities to explore listings (sample + live remote jobs).";
  } else if (/interview/.test(q)) {
    reply = "To improve interview performance:\n• Practise out loud — use AI Mock Interview (Technical, HR, Behavioral)\n• Use STAR for behavioural answers\n• Explain your approach, complexity and edge cases for coding questions\n• Review the feedback report and re-practise weak dimensions\n• Be ready to discuss every project on your resume in depth.";
  } else if (/next|learn|skill|roadmap|prepare/.test(q)) {
    const list = gap.priority.slice(0, 5);
    reply = `For a ${role}${company ? " at " + company.name : ""}, the highest-impact skills are:\n${req.skills.slice(0, 8).map((s) => `• ${s.name}${s.w >= 3 ? " (high priority)" : ""}`).join("\n")}\n\n${haveData ? `Based on your profile (${gap.matchPercent}% match), start with: ${list.map((x) => x.name).join(", ") || "polishing projects and interviews"}.` : "Upload your resume to personalise this list."}\nGenerate a week-by-week plan in Career Roadmap.`;
  } else if (/hello|hi\b|hey/.test(q)) {
    reply = `Hi ${user.name.split(" ")[0]}! I'm the SMVEC AI Career Mentor. Ask me about skills for a role, preparing for a company, improving your resume, project ideas, or off-campus strategy.`;
  } else {
    reply = `I can help with: skills for a role (try “Which skills should I learn for a Data Analyst role?”), company preparation (“What should I prepare for TCS?”), resume feedback, project ideas, matching companies, off-campus strategy and interview practice.${target ? `\n\nYour current target is ${target.name} — ${ctx.profile.targetRole ?? "role not set"}.` : ""}`;
  }
  void ROLE_TEMPLATES;
  return { reply: reply + "\n\n— Demo mode: rule-based mentor using your profile data. Configure OPENAI_API_KEY for full LLM conversations.", mode: "demo" };
});
