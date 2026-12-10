import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  jsonb,
  real,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export type Role = "STUDENT" | "OFFICER" | "ADMIN";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash"),
  role: text("role").$type<Role>().notNull().default("STUDENT"),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
});

export type SkillEntry = { name: string; level: number };

export const studentProfiles = pgTable("student_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  departmentCode: text("department_code"),
  regNo: text("reg_no"),
  studyYear: integer("study_year"),
  graduationYear: integer("graduation_year"),
  cgpa: real("cgpa"),
  targetCompanySlug: text("target_company_slug"),
  targetRole: text("target_role"),
  skills: jsonb("skills").$type<SkillEntry[]>().notNull().default([]),
  consentResume: boolean("consent_resume").notNull().default(false),
  shareWithOfficers: boolean("share_with_officers").notNull().default(false),
  atsScore: integer("ats_score"),
  verified: boolean("verified").notNull().default(false),
  bio: text("bio"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const resumes = pgTable("resumes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  filename: text("filename").notNull(),
  fileType: text("file_type").notNull(),
  text: text("text").notNull(),
  parsed: jsonb("parsed").$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const resumeReports = pgTable("resume_reports", {
  id: serial("id").primaryKey(),
  resumeId: integer("resume_id").notNull().references(() => resumes.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  companySlug: text("company_slug"),
  role: text("role"),
  jobDescription: text("job_description"),
  overall: integer("overall").notNull(),
  report: jsonb("report").$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const skills = pgTable("skills", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  category: text("category").notNull(),
});

export const jobRoles = pgTable("job_roles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description").notNull(),
  skills: jsonb("skills").$type<{ name: string; w: number }[]>().notNull(),
});

export type CompanyRole = { name: string; skills: { name: string; w: number }[]; keywords: string[] };
export type CompanyProfile = {
  category: string;
  type: string;
  roles: CompanyRole[];
  fresher: string;
  internships: string;
  eligibility: string[];
  qualifications: string[];
  process: string[];
  assessment: string[];
  topics: string[];
  programming: string[];
  hiringNotes: string;
};

export const companies = pgTable("companies", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  industry: text("industry").notNull(),
  domains: jsonb("domains").$type<string[]>().notNull().default([]),
  careersUrl: text("careers_url"),
  overview: text("overview").notNull(),
  profile: jsonb("profile").$type<CompanyProfile>().notNull(),
  isCustom: boolean("is_custom").notNull().default(false),
  createdBy: integer("created_by"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const companyJobDescriptions = pgTable("company_job_descriptions", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  description: text("description").notNull(),
  source: text("source").notNull().default("user"),
  userId: integer("user_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const companySkillRequirements = pgTable("company_skill_requirements", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  skill: text("skill").notNull(),
  importance: integer("importance").notNull().default(2),
});

export const roadmaps = pgTable("roadmaps", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  careerPath: text("career_path").notNull(),
  companySlug: text("company_slug"),
  role: text("role").notNull(),
  data: jsonb("data").$type<Record<string, unknown>>().notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const roadmapMilestones = pgTable("roadmap_milestones", {
  id: serial("id").primaryKey(),
  roadmapId: integer("roadmap_id").notNull().references(() => roadmaps.id, { onDelete: "cascade" }),
  phase: integer("phase").notNull(),
  week: integer("week").notNull(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  done: boolean("done").notNull().default(false),
  doneAt: timestamp("done_at"),
});

export const mockInterviews = pgTable("mock_interviews", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  companySlug: text("company_slug"),
  role: text("role").notNull(),
  category: text("category").notNull(),
  difficulty: text("difficulty").notNull(),
  questions: jsonb("questions").$type<Record<string, unknown>[]>().notNull(),
  answers: jsonb("answers").$type<Record<string, unknown>[]>().notNull().default([]),
  status: text("status").notNull().default("IN_PROGRESS"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const interviewResults = pgTable("interview_results", {
  id: serial("id").primaryKey(),
  interviewId: integer("interview_id").notNull().unique().references(() => mockInterviews.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  overall: integer("overall").notNull(),
  report: jsonb("report").$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const placementRecords = pgTable("placement_records", {
  id: serial("id").primaryKey(),
  company: text("company").notNull(),
  role: text("role").notNull(),
  academicYear: text("academic_year").notNull(),
  departmentCode: text("department_code").notNull(),
  eligibleBranches: text("eligible_branches"),
  selected: integer("selected").notNull().default(0),
  avgPackage: real("avg_package"),
  highestPackage: real("highest_package"),
  skills: jsonb("skills").$type<string[]>().notNull().default([]),
  stages: text("stages"),
  info: text("info"),
  isDemo: boolean("is_demo").notNull().default(false),
  verified: boolean("verified").notNull().default(false),
  createdBy: integer("created_by"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const deptYearStats = pgTable(
  "dept_year_stats",
  {
    id: serial("id").primaryKey(),
    departmentCode: text("department_code").notNull(),
    academicYear: text("academic_year").notNull(),
    registered: integer("registered").notNull(),
    eligible: integer("eligible").notNull(),
    isDemo: boolean("is_demo").notNull().default(false),
  },
  (t) => [uniqueIndex("dept_year_unique").on(t.departmentCode, t.academicYear)],
);

export const deptReadiness = pgTable("dept_readiness", {
  id: serial("id").primaryKey(),
  departmentCode: text("department_code").notNull(),
  academicYear: text("academic_year").notNull(),
  dimension: text("dimension").notNull(),
  score: integer("score").notNull(),
  isDemo: boolean("is_demo").notNull().default(false),
});

export const jobOpportunities = pgTable("job_opportunities", {
  id: serial("id").primaryKey(),
  externalId: text("external_id").unique(),
  title: text("title").notNull(),
  company: text("company").notNull(),
  location: text("location").notNull().default("Not specified"),
  mode: text("mode").notNull().default("onsite"),
  type: text("type").notNull().default("fresher"),
  skills: jsonb("skills").$type<string[]>().notNull().default([]),
  salary: text("salary"),
  deadline: text("deadline"),
  url: text("url").notNull(),
  source: text("source").notNull().default("sample"),
  isSample: boolean("is_sample").notNull().default(false),
  description: text("description"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const jobApplications = pgTable(
  "job_applications",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    jobId: integer("job_id").notNull().references(() => jobOpportunities.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("Saved"),
    notes: text("notes"),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("app_user_job").on(t.userId, t.jobId)],
);

export const recruiters = pgTable("recruiters", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  companyName: text("company_name").notNull(),
  email: text("email").notNull(),
  status: text("status").notNull().default("ACTIVE"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const jobRequirements = pgTable("job_requirements", {
  id: serial("id").primaryKey(),
  recruiterId: integer("recruiter_id").references(() => recruiters.id, { onDelete: "set null" }),
  company: text("company").notNull(),
  role: text("role").notNull(),
  description: text("description"),
  minCgpa: real("min_cgpa"),
  branches: jsonb("branches").$type<string[]>().notNull().default([]),
  skills: jsonb("skills").$type<string[]>().notNull().default([]),
  openings: integer("openings"),
  status: text("status").notNull().default("OPEN"),
  createdBy: integer("created_by"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const shortlists = pgTable(
  "shortlists",
  {
    id: serial("id").primaryKey(),
    requirementId: integer("requirement_id").notNull().references(() => jobRequirements.id, { onDelete: "cascade" }),
    studentUserId: integer("student_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("Shortlisted"),
    note: text("note"),
    decidedBy: integer("decided_by"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("shortlist_unique").on(t.requirementId, t.studentUserId)],
);

export const trainingRecommendations = pgTable("training_recommendations", {
  id: serial("id").primaryKey(),
  departmentCode: text("department_code").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  focusArea: text("focus_area").notNull(),
  status: text("status").notNull().default("PLANNED"),
  baselineScore: integer("baseline_score"),
  currentScore: integer("current_score"),
  isDemo: boolean("is_demo").notNull().default(false),
  createdBy: integer("created_by"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const adminRecords = pgTable("admin_records", {
  id: serial("id").primaryKey(),
  actorId: integer("actor_id"),
  actorName: text("actor_name"),
  action: text("action").notNull(),
  details: text("details"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
