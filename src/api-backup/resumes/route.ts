import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { resumeReports, resumes, studentProfiles } from "@/db/schema";
import { route, ApiError } from "@/lib/api";
import { analyzeGeneric, parseResume } from "@/lib/analyzer";
import { getProfile } from "@/lib/server";

const MAX = 5 * 1024 * 1024;

async function extractText(buf: Buffer, type: "pdf" | "docx"): Promise<string> {
  if (type === "pdf") {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: new Uint8Array(buf) });
    try {
      const r = await parser.getText();
      return r.text;
    } finally {
      await parser.destroy();
    }
  }
  const mammoth = (await import("mammoth")).default;
  const r = await mammoth.extractRawText({ buffer: buf });
  return r.value;
}

export const GET = route({}, async (_req, user) => {
  const rows = await db.select({ id: resumes.id, label: resumes.label, filename: resumes.filename, fileType: resumes.fileType, parsed: resumes.parsed, createdAt: resumes.createdAt }).from(resumes).where(eq(resumes.userId, user.id)).orderBy(desc(resumes.createdAt));
  const reports = await db.select().from(resumeReports).where(and(eq(resumeReports.userId, user.id), isNull(resumeReports.companySlug)));
  return { resumes: rows.map((r) => ({ ...r, report: reports.find((x) => x.resumeId === r.id)?.report ?? null })) };
});

export const POST = route({}, async (req, user) => {
  const form = await req.formData();
  const file = form.get("file");
  const consent = form.get("consent") === "true";
  const label = String(form.get("label") || "").trim().slice(0, 60);
  if (!consent) throw new ApiError(400, "Please give consent for resume processing before uploading.");
  if (!(file instanceof File)) throw new ApiError(400, "Please choose a PDF or DOCX file.");
  if (file.size > MAX) throw new ApiError(400, "File is too large (max 5 MB).");
  const buf = Buffer.from(await file.arrayBuffer());
  const name = file.name.toLowerCase();
  const isPdf = name.endsWith(".pdf") && buf.subarray(0, 4).toString() === "%PDF";
  const isDocx = name.endsWith(".docx") && buf.subarray(0, 2).toString() === "PK";
  if (!isPdf && !isDocx) throw new ApiError(400, "Only valid PDF and DOCX files are supported.");
  let text = "";
  try {
    text = await extractText(buf, isPdf ? "pdf" : "docx");
  } catch {
    throw new ApiError(422, "We could not read this file. It may be encrypted, corrupted or a scanned image — try exporting a text-based PDF/DOCX.");
  }
  if (text.trim().length < 80) throw new ApiError(422, "Very little text could be extracted. Scanned/image-only resumes are not supported — please upload a text-based file.");

  const parsed = parseResume(text);
  const report = analyzeGeneric(parsed);
  const [row] = await db.insert(resumes).values({ userId: user.id, label: label || file.name.replace(/\.(pdf|docx)$/i, ""), filename: file.name.slice(0, 120), fileType: isPdf ? "pdf" : "docx", text: text.slice(0, 60000), parsed: parsed as unknown as Record<string, unknown> }).returning({ id: resumes.id });
  await db.insert(resumeReports).values({ resumeId: row.id, userId: user.id, overall: report.overall, report: report as unknown as Record<string, unknown> });
  await getProfile(user.id);
  await db.update(studentProfiles).set({ atsScore: report.overall, consentResume: true, updatedAt: new Date() }).where(eq(studentProfiles.userId, user.id));
  return { id: row.id, parsed, report };
});

export const DELETE = route({}, async (req, user) => {
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!id) throw new ApiError(400, "Missing id");
  await db.delete(resumes).where(and(eq(resumes.id, id), eq(resumes.userId, user.id)));
  return { ok: true };
});
