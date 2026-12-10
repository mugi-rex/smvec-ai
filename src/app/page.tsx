import Link from "next/link";
import { ArrowRight, BarChart3, Bot, Building2, CheckCircle2, FileSearch, FlaskConical, GraduationCap, Lightbulb, Map as MapIcon, MessagesSquare, ShieldCheck, Sparkles, Target, TrendingUp, Upload, Briefcase } from "lucide-react";


const STEPS = [
  { i: Upload, t: "Upload your resume", d: "PDF or DOCX — parsed securely with your consent." },
  { i: Building2, t: "Select your target company", d: "Any company: on-campus or off-campus, national or global." },
  { i: Target, t: "Discover your skill gaps", d: "See matching, weak and missing skills for the exact role." },
  { i: MapIcon, t: "Follow your roadmap", d: "A week-by-week plan adapted to company, role and your skills." },
  { i: MessagesSquare, t: "Practice AI interviews", d: "Company- and resume-based practice with a feedback report." },
  { i: TrendingUp, t: "Track your readiness", d: "Watch your placement readiness index improve over time." },
];

const SIGNATURE = [
  { i: FileSearch, t: "Company-Specific ATS Intelligence", d: "Resume compatibility for Google, Microsoft, TCS or any company you add — with an explanation of why you match or not." },
  { i: MapIcon, t: "Company-Wise Career Roadmap", d: "Roadmaps change with the company, job role, job description and what you already know." },
  { i: Briefcase, t: "Off-Campus Discovery", d: "Not limited to campus drives: discover jobs and internships and track every application." },
  { i: FlaskConical, t: "What-If Readiness Simulator", d: "See how learning SQL or building projects could change your readiness for a specific role." },
  { i: Lightbulb, t: "College Improvement Advisor", d: "Department heatmaps and training recommendations from aggregated, anonymised data." },
];

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grad-bg flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold text-white shadow-lg shadow-blue-900/40">S</span>
          <span className="leading-tight"><span className="block font-bold text-white">SMVEC AI</span><span className="block text-[10px] text-slate-500">Resume and Placement AI</span></span>
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <a href="#how" className="hidden px-3 py-2 text-slate-400 hover:text-white md:block">How it works</a>
          <a href="#features" className="hidden px-3 py-2 text-slate-400 hover:text-white md:block">Features</a>
          <a href="#benefits" className="hidden px-3 py-2 text-slate-400 hover:text-white md:block">Benefits</a>
         <>
  <Link href="/login" className="rounded-lg px-4 py-2 text-slate-200 hover:bg-white/5">Log in</Link>
  <Link href="/register" className="grad-bg rounded-lg px-4 py-2 font-medium text-white">Get started</Link>
</>
        </nav>
      </header>

      <section className="mx-auto max-w-7xl px-6 pb-16 pt-10 text-center md:pt-16">
        <span className="glass inline-flex items-center gap-2 !rounded-full px-4 py-1.5 text-xs text-cyan-200"><Sparkles className="h-3.5 w-3.5" /> Sri Manakula Vinayagar Engineering College · Puducherry</span>
        <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-extrabold leading-tight tracking-tight text-white md:text-6xl">
          Your Career. Your Dream Company. <span className="grad-text">Your Future Starts Here.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-3xl text-base text-slate-400 md:text-lg">
          An intelligent placement ecosystem that transforms resumes into opportunities through AI-powered analysis, company-specific preparation and career intelligence.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="#features" className="grad-bg inline-flex items-center gap-2 rounded-xl px-6 py-3 font-semibold text-white shadow-xl shadow-blue-900/40 transition hover:brightness-110">Analyze My Resume <ArrowRight className="h-4 w-4" /></Link>
          <Link href="#benefits" className="glass glass-hover inline-flex items-center gap-2 !rounded-xl px-6 py-3 font-semibold text-white">Explore Companies</Link>
          <Link href="#how" className="glass glass-hover inline-flex items-center gap-2 !rounded-xl px-6 py-3 font-semibold text-white">Build My Career Roadmap</Link>
        </div>
        <p className="mt-4 text-xs font-medium tracking-widest text-slate-500">ANALYZE. PREPARE. CONNECT. GET PLACED.</p>

        <div className="mx-auto mt-14 grid max-w-5xl gap-4 text-left sm:grid-cols-2 lg:grid-cols-3">
          <div className="glass float p-5">
            <p className="text-xs text-slate-400">ATS Resume Score</p>
            <div className="mt-2 flex items-end gap-2"><span className="text-4xl font-bold text-white">78</span><span className="pb-1 text-sm text-slate-500">/100</span></div>
            <div className="mt-3 h-2 rounded-full bg-white/10"><div className="grad-bg h-2 w-[78%] rounded-full" /></div>
            <p className="mt-2 text-[11px] text-slate-500">Keywords 72% · Structure 85% · Projects 70%</p>
          </div>
          <div className="glass p-5">
            <p className="text-xs text-slate-400">Placement Readiness Index</p>
            <div className="mt-2 flex items-end gap-2"><span className="text-4xl font-bold text-white">64</span><span className="pb-1 text-sm text-emerald-400">▲ +11 this month</span></div>
            <div className="mt-3 flex gap-1">{[40, 52, 58, 64].map((h) => <div key={h} className="flex-1 rounded bg-cyan-400/40" style={{ height: h * 0.6 }} />)}</div>
          </div>
          <div className="glass p-5">
            <p className="text-xs text-slate-400">Company Match</p>
            <p className="mt-2 text-lg font-semibold text-white">Microsoft · Software Engineer</p>
            <div className="mt-2 flex items-center gap-2"><span className="text-3xl font-bold grad-text">78%</span><span className="text-xs text-slate-500">compatibility</span></div>
            <p className="mt-1 text-[11px] text-slate-500">Missing: System Design, Azure</p>
          </div>
          <div className="glass p-5">
            <p className="text-xs text-slate-400">Skill Gap Analysis</p>
            <div className="mt-3 space-y-2">
              {[["DSA", 60], ["SQL", 35], ["Python", 75]].map(([n, v]) => (
                <div key={n as string}><div className="mb-1 flex justify-between text-[11px] text-slate-400"><span>{n}</span><span>{v}%</span></div><div className="h-1.5 rounded-full bg-white/10"><div className="h-1.5 rounded-full bg-violet-400" style={{ width: `${v}%` }} /></div></div>
              ))}
            </div>
          </div>
          <div className="glass p-5">
            <p className="text-xs text-slate-400">Career Roadmap Progress</p>
            <div className="mt-2 text-3xl font-bold text-white">9 / 22</div>
            <div className="mt-3 h-2 rounded-full bg-white/10"><div className="h-2 w-[41%] rounded-full bg-blue-400" /></div>
            <p className="mt-2 text-[11px] text-slate-500">Next: Learn SQL joins & window functions</p>
          </div>
          <div className="glass p-5">
            <p className="text-xs text-slate-400">Latest Industry Updates</p>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-300">
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />Generative AI skills in focus</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />Cloud + DevOps basics expected</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />SQL still a top screening skill</li>
            </ul>
          </div>
        </div>
        <p className="mt-3 text-[11px] text-slate-600">Dashboard cards above are an illustrative preview with sample values.</p>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-6 py-14">
        <h2 className="text-center text-3xl font-bold text-white">Five signature capabilities</h2>
        <p className="mx-auto mt-2 max-w-2xl text-center text-slate-400">More than a resume scanner — a complete placement intelligence platform.</p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {SIGNATURE.map((s) => (
            <div key={s.t} className="glass glass-hover p-5">
              <span className="grad-bg inline-flex h-10 w-10 items-center justify-center rounded-xl"><s.i className="h-5 w-5 text-white" /></span>
              <h3 className="mt-4 text-sm font-semibold text-white">{s.t}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="mx-auto max-w-7xl px-6 py-14">
        <h2 className="text-center text-3xl font-bold text-white">How it works</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s, n) => (
            <div key={s.t} className="glass glass-hover flex gap-4 p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-blue-400/30 bg-blue-500/10 text-sm font-bold text-blue-300">{n + 1}</span>
              <div><h3 className="flex items-center gap-2 font-semibold text-white"><s.i className="h-4 w-4 text-cyan-300" />{s.t}</h3><p className="mt-1 text-sm text-slate-400">{s.d}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section id="benefits" className="mx-auto max-w-7xl px-6 py-14">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="glass p-7">
            <GraduationCap className="h-8 w-8 text-blue-300" />
            <h3 className="mt-3 text-xl font-bold text-white">For students</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              {["Know exactly how your resume fits a specific company and role", "Get a personalised roadmap instead of generic advice", "Practise interviews and see measurable improvement", "Explore off-campus jobs and track applications in one place", "Own your data: consent, export and delete at any time"].map((x) => <li key={x} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />{x}</li>)}
            </ul>
          </div>
          <div className="glass p-7">
            <BarChart3 className="h-8 w-8 text-violet-300" />
            <h3 className="mt-3 text-xl font-bold text-white">For the college</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              {["Department-wise readiness heatmaps from anonymised, aggregated data", "Placement analytics with CSV/Excel import of verified records", "Actionable training recommendations with effectiveness tracking", "Candidate filtering that keeps humans in every decision", "Role-based access and audit trail for sensitive data"].map((x) => <li key={x} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />{x}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 pb-20">
        <div className="glass p-8 text-center">
          <Bot className="mx-auto h-9 w-9 text-cyan-300" />
          <h2 className="mt-3 text-2xl font-bold text-white">Ready to get placement-ready?</h2>
          <p className="mt-2 text-sm text-slate-400">Create a free student account, or explore with the demo accounts on the login page.</p>
          <div className="mt-5 flex justify-center gap-3">
<Link href="/register" className="grad-bg rounded-xl px-6 py-3 font-semibold text-white">Create account</Link>
<Link href="/login" className="glass !rounded-xl px-6 py-3 font-semibold text-white">Log in</Link>          </div>
          <p className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-slate-500"><ShieldCheck className="h-3.5 w-3.5" /> ATS and readiness scores are estimates. Employers use different screening systems. Placement statistics shown in demo mode are DEMO DATA.</p>
        </div>
      </section>
    </div>
  );
}
