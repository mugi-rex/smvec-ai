# SMVEC RESUME AND PLACEMENT AI (SMVEC AI)

**Analyze. Prepare. Connect. Get Placed.**
AI-powered resume analysis, company intelligence and placement management for Sri Manakula Vinayagar Engineering College (SMVEC), Puducherry.

## Stack
Next.js (App Router) · TypeScript · Tailwind CSS · Recharts · Lucide · PostgreSQL + Drizzle ORM · JWT cookie auth (jose + bcryptjs) · pdf-parse + mammoth (resume parsing) · xlsx (CSV/Excel import) · optional OpenAI-compatible LLM.

## Run locally
```bash
npm install
cp .env.example .env          # edit DATABASE_URL / AUTH_SECRET
npx drizzle-kit push          # create tables
npm run dev                   # http://localhost:3000
```
On first request the app seeds the company directory, role templates, **DEMO** placement analytics and demo accounts (disable with `SEED_DEMO_ACCOUNTS=false`).

Demo accounts (password `Demo@1234`): `student@smvec.demo`, `officer@smvec.demo`, `admin@smvec.demo`. Change/delete them before real deployment.

## Modules
| Area | Pages |
|---|---|
| Student | Dashboard, Resume Analyzer, Company Intelligence (+profile), Company Comparison, Company ATS Analysis, Skill Gap Detector, Career Roadmap, Mock Interview, What-If Simulator, Off-Campus Jobs, Application Tracker, Industry Radar, AI Mentor, Profile, Settings |
| Officer | Officer dashboard (candidate filtering, requirements, recruiters, shortlists, import), Placement Insights, Placement Records, College Improvement Advisor (heatmap, bottlenecks, training tracking) |
| Admin | Admin dashboard (overview, users, data management, training effectiveness, audit log) |

## How scoring works (transparent)
* **ATS score** – heuristic across structure, keywords, skills, formatting, projects, education and experience. It is an *estimate*; employers use different systems and this does **not** reproduce any proprietary ATS.
* **Company compatibility** – weighted skill coverage vs. the role's requirements (role template + company focus + pasted job description), keyword match, project relevance, education and experience.
* **Readiness index** – 30% ATS, 30% skill match, 15% roadmap progress, 15% mock interviews, 10% application activity.
* **What-If simulator** – applies assumed skill improvements and recomputes the same formulas. Illustrative only.

## Data integrity & honesty
* Company *careers links* are the only “verified” source links. Recruitment stages are historical/publicly-reported patterns; skills/topics are AI-generated suggestions. Each section is labelled.
* All initial placement statistics are **DEMO DATA** with fictional anonymised company names; job listings seeded in the DB are **SAMPLE** (no salary/deadline). Live remote jobs come from the public Remotive API; industry news from Hacker News and GitHub APIs (shown only when reachable).
* Practice interview questions are AI-generated – not actual or leaked company questions.
* Without `OPENAI_API_KEY` the app clearly runs in **demo mode** (rule-based mentor, heuristic evaluation).

## Privacy & security
Role-based access (STUDENT / OFFICER / ADMIN) enforced on every API route; registration only creates students; passwords hashed with bcrypt; signed httpOnly session cookies; upload validation (type, magic bytes, size); consent before resume processing; officers see only opted-in profile fields (never resume text); data export & deletion in Settings; audit log for staff actions; officer filtering never auto-rejects — shortlisting is a recorded human decision. No protected characteristics are used for scoring.

## Importing verified records
Officers/admins: *Placement Records → Import* (or Admin → Data management). Templates in `public/samples/`. Supported: placement records, department cohort sizes, student roster. Optionally remove demo data after importing.

## Environment variables
See `.env.example`.

## Database
Schema in `src/db/schema.ts` (users, student_profiles, departments, resumes, resume_reports, skills, job_roles, companies, company_job_descriptions, company_skill_requirements, roadmaps, roadmap_milestones, mock_interviews, interview_results, placement_records, dept_year_stats, dept_readiness, job_opportunities, job_applications, recruiters, job_requirements, shortlists, training_recommendations, notifications, admin_records).

## End-to-end flows to try
1. Register → Resume Analyzer (upload PDF/DOCX) → Companies → Google → *Analyze my resume for this role* → Skill gap → Roadmap → Mock Interview → Dashboard readiness.
2. Log in as officer → Officer dashboard → Import (CSV) → Candidate search → Shortlist → Advisor (heatmap, recommendations, plan training).
