import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { interviewResults, mockInterviews } from "@/db/schema";
import { route, ApiError } from "@/lib/api";
import { buildQuestions, evaluateAnswer, CATEGORIES, PRACTICE_LABEL, type Question } from "@/lib/interview";
import { callLLM } from "@/lib/llm";
import { getCompany, notify, requirementsFor, studentContext } from "@/lib/server";

type Ans = { questionId: string; answer: string; scores: Record<string, number>; overall: number; feedback: string[]; missed: string[] };

export const GET = route({}, async (req, user) => {
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (id) {
    const [iv] = await db.select().from(mockInterviews).where(and(eq(mockInterviews.id, id), eq(mockInterviews.userId, user.id)));
    if (!iv) throw new ApiError(404, "Interview not found");
    const [res] = await db.select().from(interviewResults).where(eq(interviewResults.interviewId, id));
    return { interview: { ...iv, questions: (iv.questions as unknown as Question[]).map(({ answer: _a, ...q }) => q) }, result: res ?? null, label: PRACTICE_LABEL };
  }
  const rows = await db.select({ id: mockInterviews.id, companySlug: mockInterviews.companySlug, role: mockInterviews.role, category: mockInterviews.category, difficulty: mockInterviews.difficulty, status: mockInterviews.status, createdAt: mockInterviews.createdAt, overall: interviewResults.overall }).from(mockInterviews).leftJoin(interviewResults, eq(interviewResults.interviewId, mockInterviews.id)).where(eq(mockInterviews.userId, user.id)).orderBy(desc(mockInterviews.createdAt)).limit(40);
  return { history: rows, categories: CATEGORIES };
});

const start = z.object({ companySlug: z.string().nullable().optional(), role: z.string().trim().min(2).max(80), category: z.string(), difficulty: z.enum(["Easy", "Medium", "Hard"]), count: z.number().int().min(3).max(10).default(5), jd: z.string().max(8000).optional() });

export const POST = route({}, async (req, user) => {
  const b = start.parse(await req.json());
  const ctx = await studentContext(user.id);
  const company = await getCompany(b.companySlug);
  const r = requirementsFor(company, b.role, b.jd);
  const qs = buildQuestions({ category: b.category, difficulty: b.difficulty, req: r, parsed: ctx.parsed, jd: b.jd, process: company?.profile.process, topics: company?.profile.topics, count: b.count }).slice(0, b.count);
  if (!qs.length) throw new ApiError(400, "Could not generate questions for this setup.");
  const [iv] = await db.insert(mockInterviews).values({ userId: user.id, companySlug: company?.slug ?? null, role: r.role, category: b.category, difficulty: b.difficulty, questions: qs as unknown as Record<string, unknown>[] }).returning({ id: mockInterviews.id });
  return { id: iv.id, label: PRACTICE_LABEL, questions: qs.map(({ answer: _a, ...q }) => q) };
});

const ansSchema = z.object({ id: z.number().int(), questionId: z.string(), answer: z.string().max(5000) });

export const PUT = route({}, async (req, user) => {
  const b = ansSchema.parse(await req.json());
  const [iv] = await db.select().from(mockInterviews).where(and(eq(mockInterviews.id, b.id), eq(mockInterviews.userId, user.id)));
  if (!iv || iv.status === "COMPLETED") throw new ApiError(404, "Active interview not found");
  const q = (iv.questions as unknown as Question[]).find((x) => x.id === b.questionId);
  if (!q) throw new ApiError(400, "Unknown question");
  const ev = evaluateAnswer(q, b.answer);
  const rec: Ans = { questionId: q.id, answer: b.answer, ...ev };
  const answers = [...(iv.answers as unknown as Ans[]).filter((a) => a.questionId !== q.id), rec];
  await db.update(mockInterviews).set({ answers: answers as unknown as Record<string, unknown>[] }).where(eq(mockInterviews.id, iv.id));
  return { evaluation: { scores: ev.scores, overall: ev.overall, feedback: ev.feedback }, answered: answers.length };
});

export const PATCH = route({}, async (req, user) => {
  const { id } = z.object({ id: z.number().int() }).parse(await req.json());
  const [iv] = await db.select().from(mockInterviews).where(and(eq(mockInterviews.id, id), eq(mockInterviews.userId, user.id)));
  if (!iv) throw new ApiError(404, "Interview not found");
  const qs = iv.questions as unknown as Question[];
  const answers = iv.answers as unknown as Ans[];
  if (!answers.length) throw new ApiError(400, "Answer at least one question before finishing.");
  const dims = ["relevance", "technical", "problemSolving", "clarity", "structure"];
  const avg = Object.fromEntries(dims.map((d) => [d, Math.round(answers.reduce((a, b) => a + (b.scores[d] ?? 0), 0) / answers.length)]));
  const overall = Math.round(answers.reduce((a, b) => a + b.overall, 0) / answers.length);
  const names: Record<string, string> = { relevance: "Answer relevance", technical: "Technical accuracy", problemSolving: "Problem-solving ability", clarity: "Communication clarity", structure: "Answer structure" };
  const improve = dims.filter((d) => avg[d] < 60).map((d) => `${names[d]} (${avg[d]}/100)`);
  const missed = Array.from(new Set(answers.flatMap((a) => a.missed))).slice(0, 10);
  const company = await getCompany(iv.companySlug);
  const ctx = await studentContext(user.id);
  const practice = buildQuestions({ category: iv.category, difficulty: iv.difficulty, req: requirementsFor(company, iv.role), parsed: ctx.parsed, process: company?.profile.process, topics: company?.profile.topics, count: 3 }).slice(0, 3).map((q) => q.text);
  const unanswered = qs.length - answers.length;
  let aiSummary: string | null = null;
  aiSummary = await callLLM([{ role: "system", content: "You are an interview coach. Give a concise (max 120 words), encouraging, specific summary of the candidate's performance and 3 action items." }, { role: "user", content: `Role: ${iv.role}. Category: ${iv.category}. Scores: ${JSON.stringify(avg)}. Missed concepts: ${missed.join(", ")}. Answers: ${answers.map((a) => a.answer.slice(0, 300)).join(" || ")}` }], 350);
  const report = {
    overall, dimensions: avg, labels: names, areas: improve, missedConcepts: missed, practiceQuestions: practice, unanswered, aiSummary, mode: aiSummary ? "llm" : "demo-heuristic",
    note: "Scores come from a transparent keyword/structure heuristic (not a human or live-LLM judge unless an AI summary is shown). Use as practice feedback only.",
    perQuestion: qs.map((q) => ({ id: q.id, text: q.text, category: q.category, ...(answers.find((a) => a.questionId === q.id) ? { answer: answers.find((a) => a.questionId === q.id)!.answer, overall: answers.find((a) => a.questionId === q.id)!.overall, feedback: answers.find((a) => a.questionId === q.id)!.feedback } : {}) })),
  };
  await db.update(mockInterviews).set({ status: "COMPLETED", completedAt: new Date() }).where(eq(mockInterviews.id, id));
  await db.delete(interviewResults).where(eq(interviewResults.interviewId, id));
  await db.insert(interviewResults).values({ interviewId: id, userId: user.id, overall, report: report as unknown as Record<string, unknown> });
  await notify(user.id, "Mock interview complete", `You scored ${overall}/100 in your ${iv.category} practice interview.`);
  return { report };
});
