import * as XLSX from "xlsx";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { deptYearStats, placementRecords, studentProfiles, users } from "@/db/schema";
import { route, ApiError } from "@/lib/api";
import { STAFF } from "@/lib/auth";
import { audit } from "@/lib/server";
import { randomBytes } from "crypto";

type Row = Record<string, string>;
const norm = (k: string) => k.toLowerCase().replace(/[^a-z0-9]/g, "");
const num = (v: string | undefined) => {
  if (v === undefined || v === "") return null;
  const n = Number(String(v).replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : null;
};
const list = (v: string | undefined) => (v ?? "").split(/[;,|]/).map((s) => s.trim()).filter(Boolean);

export const POST = route({ roles: STAFF }, async (req, user) => {
  const form = await req.formData();
  const file = form.get("file");
  const type = String(form.get("type") || "placements");
  const clearDemo = form.get("clearDemo") === "true";
  if (!(file instanceof File)) throw new ApiError(400, "Choose a CSV or Excel file.");
  if (file.size > 4 * 1024 * 1024) throw new ApiError(400, "File too large (max 4 MB).");
  if (!/\.(csv|xlsx|xls)$/i.test(file.name)) throw new ApiError(400, "Only .csv, .xlsx and .xls files are supported.");
  let rows: Row[];
  try {
    const wb = XLSX.read(Buffer.from(await file.arrayBuffer()), { type: "buffer" });
    const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], { defval: "" });
    rows = raw.slice(0, 5000).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [norm(k), String(v).trim()])));
  } catch {
    throw new ApiError(422, "Could not read this file. Check that it is a valid CSV/Excel file.");
  }
  if (!rows.length) throw new ApiError(422, "The file contains no data rows.");
  const errors: string[] = [];
  let imported = 0;

  if (type === "placements") {
    const vals: (typeof placementRecords.$inferInsert)[] = [];
    rows.forEach((r, i) => {
      const company = r.company || r.companyname;
      const role = r.role || r.jobrole;
      const year = r.academicyear || r.year || r.recruitmentyear;
      const dept = (r.department || r.departmentcode || r.dept || "").toUpperCase();
      if (!company || !role || !/^\d{4}-\d{2}$/.test(year ?? "") || !dept) return void errors.push(`Row ${i + 2}: company, role, academic year (e.g. 2024-25) and department are required.`);
      vals.push({ company, role, academicYear: year, departmentCode: dept, eligibleBranches: r.eligiblebranches || null, selected: Math.round(num(r.selected ?? r.studentsselected) ?? 0), avgPackage: num(r.avgpackage ?? r.averagepackage), highestPackage: num(r.highestpackage), skills: list(r.skills ?? r.requiredskills), stages: r.stages || r.recruitmentstages || null, info: r.info || null, isDemo: false, verified: true, createdBy: user.id });
    });
    if (vals.length) await db.insert(placementRecords).values(vals);
    imported = vals.length;
    if (clearDemo && imported) await db.delete(placementRecords).where(eq(placementRecords.isDemo, true));
  } else if (type === "cohorts") {
    for (const [i, r] of rows.entries()) {
      const dept = (r.department || r.departmentcode || "").toUpperCase();
      const year = r.academicyear || r.year;
      const registered = num(r.registered ?? r.totalregistered);
      const eligible = num(r.eligible ?? r.eligiblestudents);
      if (!dept || !/^\d{4}-\d{2}$/.test(year ?? "") || registered === null || eligible === null) { errors.push(`Row ${i + 2}: department, academic year, registered and eligible are required.`); continue; }
      await db.insert(deptYearStats).values({ departmentCode: dept, academicYear: year, registered, eligible, isDemo: false }).onConflictDoUpdate({ target: [deptYearStats.departmentCode, deptYearStats.academicYear], set: { registered, eligible, isDemo: false } });
      imported++;
    }
    if (clearDemo && imported) await db.delete(deptYearStats).where(eq(deptYearStats.isDemo, true));
  } else if (type === "students") {
    const dummy = await bcrypt.hash(randomBytes(12).toString("hex"), 4);
    void dummy;
    for (const [i, r] of rows.entries()) {
      const email = (r.email || "").toLowerCase();
      const name = r.name || r.studentname;
      if (!/^\S+@\S+\.\S+$/.test(email) || !name) { errors.push(`Row ${i + 2}: valid email and name are required.`); continue; }
      let [u] = await db.select().from(users).where(eq(users.email, email));
      if (!u) [u] = await db.insert(users).values({ email, name, passwordHash: null, role: "STUDENT" }).returning();
      if (u.role !== "STUDENT") { errors.push(`Row ${i + 2}: ${email} is a staff account and was skipped.`); continue; }
      const skills = list(r.skills).map((n) => ({ name: n, level: 2 }));
      const vals = { departmentCode: (r.department || r.departmentcode || "").toUpperCase() || null, regNo: r.regno || r.registerno || null, cgpa: num(r.cgpa), graduationYear: num(r.graduationyear) ? Math.round(num(r.graduationyear)!) : null, studyYear: num(r.studyyear) ? Math.round(num(r.studyyear)!) : null, skills, verified: true, shareWithOfficers: true };
      const [ex] = await db.select({ id: studentProfiles.id }).from(studentProfiles).where(eq(studentProfiles.userId, u.id));
      if (ex) await db.update(studentProfiles).set({ ...vals, updatedAt: new Date() }).where(eq(studentProfiles.id, ex.id));
      else await db.insert(studentProfiles).values({ userId: u.id, ...vals });
      imported++;
    }
  } else throw new ApiError(400, "Unknown import type.");

  await audit(user, "CSV_IMPORT", `${type}: ${imported} imported, ${errors.length} rejected (${file.name})`);
  return { imported, rejected: errors.length, errors: errors.slice(0, 15) };
});
