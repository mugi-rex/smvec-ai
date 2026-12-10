"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Bell, Bot, Building2, ChartColumn, Columns3, Database, FileText, FlaskConical, GitCompare, Home, LayoutDashboard, Lightbulb, LogOut, Map as MapIcon,
  Briefcase, Menu, MessagesSquare, Radar, ScanSearch, Search, Settings, ShieldCheck, Sparkles, Target, User, Users, X,
} from "lucide-react";
import { api, useApi } from "@/lib/client";
import { MentorChat } from "./MentorChat";
import { cx, inputCls } from "./ui";

type U = { id: number; name: string; email: string; role: "STUDENT" | "OFFICER" | "ADMIN" };
type Item = { href: string; label: string; icon: ReactNode };
const i = "h-4 w-4";

const HOME: Item = { href: "/", label: "Home", icon: <Home className={i} /> };
const COMMON: Item[] = [
  { href: "/companies", label: "Company Intelligence", icon: <Building2 className={i} /> },
  { href: "/compare", label: "Company Comparison", icon: <GitCompare className={i} /> },
];
const STUDENT_NAV: Item[] = [
  HOME,
  { href: "/dashboard", label: "My Dashboard", icon: <LayoutDashboard className={i} /> },
  { href: "/resume", label: "Resume Analyzer", icon: <FileText className={i} /> },
  ...COMMON,
  { href: "/ats", label: "ATS Analysis", icon: <ScanSearch className={i} /> },
  { href: "/skills", label: "Skill Gap Detector", icon: <Target className={i} /> },
  { href: "/roadmap", label: "Career Roadmap", icon: <MapIcon className={i} /> },
  { href: "/insights", label: "Placement Insights", icon: <ChartColumn className={i} /> },
  { href: "/records", label: "Placement Records", icon: <Database className={i} /> },
  { href: "/jobs", label: "Off-Campus Opportunities", icon: <Briefcase className={i} /> },
  { href: "/interview", label: "AI Mock Interview", icon: <MessagesSquare className={i} /> },
  { href: "/simulator", label: "What-If Simulator", icon: <FlaskConical className={i} /> },
  { href: "/radar", label: "Industry Skill Radar", icon: <Radar className={i} /> },
  { href: "/mentor", label: "AI Career Mentor", icon: <Bot className={i} /> },
  { href: "/tracker", label: "Application Tracker", icon: <Columns3 className={i} /> },
  { href: "/profile", label: "My Profile", icon: <User className={i} /> },
  { href: "/settings", label: "Settings", icon: <Settings className={i} /> },
];
const STAFF_COMMON: Item[] = [
  { href: "/insights", label: "Placement Insights", icon: <ChartColumn className={i} /> },
  { href: "/records", label: "Placement Records", icon: <Database className={i} /> },
  { href: "/advisor", label: "College Improvement Advisor", icon: <Lightbulb className={i} /> },
  ...COMMON,
  { href: "/jobs", label: "Off-Campus Opportunities", icon: <Briefcase className={i} /> },
  { href: "/radar", label: "Industry Skill Radar", icon: <Radar className={i} /> },
  { href: "/mentor", label: "AI Career Mentor", icon: <Bot className={i} /> },
  { href: "/profile", label: "My Profile", icon: <User className={i} /> },
  { href: "/settings", label: "Settings", icon: <Settings className={i} /> },
];
const OFFICER_NAV: Item[] = [HOME, { href: "/officer", label: "Officer Dashboard", icon: <Users className={i} /> }, ...STAFF_COMMON];
const ADMIN_NAV: Item[] = [HOME, { href: "/admin", label: "Admin Dashboard", icon: <ShieldCheck className={i} /> }, { href: "/officer", label: "Officer Dashboard", icon: <Users className={i} /> }, ...STAFF_COMMON];

const navFor = (r: U["role"]) => (r === "ADMIN" ? ADMIN_NAV : r === "OFFICER" ? OFFICER_NAV : STUDENT_NAV);

export function AppShell({ user, children }: { user: U; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [chat, setChat] = useState(false);
  const nav = navFor(user.role);
  const me = useApi<{ unread: number; aiMode: string }>("/api/me");

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link href="/" className="flex items-center gap-2.5 px-4 py-5">
        <span className="grad-bg flex h-9 w-9 items-center justify-center rounded-xl font-bold text-white shadow-lg shadow-blue-900/40">S</span>
        <span className="leading-tight">
          <span className="block text-sm font-bold text-white">SMVEC AI</span>
          <span className="block text-[10px] text-slate-500">Resume & Placement AI</span>
        </span>
      </Link>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-4">
        {nav.map((n) => {
          const active = n.href === "/" ? path === "/" : path === n.href || path.startsWith(n.href + "/");
          return (
            <Link key={n.href + n.label} href={n.href} onClick={() => setOpen(false)} className={cx("flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition", active ? "bg-gradient-to-r from-blue-600/30 to-violet-600/20 text-white ring-1 ring-blue-400/30" : "text-slate-400 hover:bg-white/5 hover:text-white")}>
              {n.icon}
              {n.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/5 p-3 text-[10px] leading-snug text-slate-500">Analyze. Prepare. Connect. Get Placed.</div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-white/5 bg-[#060a16]/80 backdrop-blur-xl lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-[#060a16]">{sidebar}</aside>
        </div>
      )}
      <div className="lg:pl-64">
        <TopBar user={user} unread={me.data?.unread ?? 0} onMenu={() => setOpen(true)} onLogout={logout} aiMode={me.data?.aiMode} />
        <main key={path} className="page-enter mx-auto max-w-7xl px-4 py-6 md:px-8">{children}</main>
        <footer className="px-8 pb-8 text-center text-[11px] text-slate-600">
          SMVEC AI · Sri Manakula Vinayagar Engineering College, Puducherry · Scores are decision-support estimates, not hiring guarantees.
        </footer>
      </div>

      {path !== "/mentor" && (
        <>
          {chat && (
            <div className="glass fixed bottom-24 right-4 z-50 flex h-[32rem] w-[22rem] max-w-[calc(100vw-2rem)] flex-col !bg-[#0a1020]/95 p-4 md:right-8">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-white"><Sparkles className="h-4 w-4 text-cyan-300" /> SMVEC AI Assistant</div>
                <button onClick={() => setChat(false)} className="text-slate-400 hover:text-white"><X className="h-4 w-4" /></button>
              </div>
              <div className="min-h-0 flex-1"><MentorChat /></div>
            </div>
          )}
          <button onClick={() => setChat((c) => !c)} aria-label="Open AI assistant" className="grad-bg float fixed bottom-6 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-xl shadow-blue-900/50 md:right-8">
            {chat ? <X className="h-6 w-6" /> : <Bot className="h-6 w-6" />}
          </button>
        </>
      )}
    </div>
  );
}

type NotifItem = { id: number; title: string; body: string; read: boolean; createdAt: string };

function TopBar({ user, unread, onMenu, onLogout, aiMode }: { user: U; unread: number; onMenu: () => void; onLogout: () => void; aiMode?: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState(false);
  const [companies, setCompanies] = useState<{ slug: string; name: string; industry: string }[]>([]);
  const [notif, setNotif] = useState<NotifItem[] | null>(null);
  const [showN, setShowN] = useState(false);
  const [showP, setShowP] = useState(false);
  const [cleared, setCleared] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const nav = navFor(user.role);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) { setShowN(false); setShowP(false); setFocus(false); }
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  async function loadCompanies() {
    if (companies.length) return;
    try {
      const r = await api<{ companies: { slug: string; name: string; industry: string }[] }>("/api/companies");
      setCompanies(r.companies);
    } catch { /* ignore */ }
  }
  async function openNotif() {
    setShowN((s) => !s);
    setShowP(false);
    if (!showN) {
      const r = await api<{ items: NotifItem[] }>("/api/notifications");
      setNotif(r.items);
      if (unread) { await api("/api/notifications", { method: "PATCH" }); setCleared(true); }
    }
  }

  const ql = q.trim().toLowerCase();
  const pageHits = ql ? nav.filter((n) => n.label.toLowerCase().includes(ql)).slice(0, 5) : [];
  const coHits = ql ? companies.filter((c) => c.name.toLowerCase().includes(ql) || c.industry.toLowerCase().includes(ql)).slice(0, 6) : [];
  const count = cleared ? 0 : unread;

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-white/5 bg-[#04060f]/70 px-4 py-3 backdrop-blur-xl md:px-8">
      <button onClick={onMenu} className="text-slate-300 lg:hidden"><Menu className="h-5 w-5" /></button>
      <div ref={box} className="flex flex-1 items-center gap-3">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input className={cx(inputCls, "pl-9")} placeholder="Search companies, pages…" value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => { setFocus(true); loadCompanies(); }} />
          {focus && ql && (
            <div className="glass absolute left-0 right-0 top-11 z-50 !bg-[#0a1020] p-2">
              {!pageHits.length && !coHits.length && <p className="p-2 text-xs text-slate-500">No matches</p>}
              {pageHits.map((p) => (
                <button key={p.href + p.label} onClick={() => { router.push(p.href); setQ(""); setFocus(false); }} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-slate-300 hover:bg-white/5">{p.icon} {p.label}</button>
              ))}
              {coHits.map((c) => (
                <button key={c.slug} onClick={() => { router.push(`/companies/${c.slug}`); setQ(""); setFocus(false); }} className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm text-slate-300 hover:bg-white/5"><span className="flex items-center gap-2"><Building2 className="h-4 w-4" /> {c.name}</span><span className="text-[10px] text-slate-500">{c.industry}</span></button>
              ))}
            </div>
          )}
        </div>
        <span className={cx("hidden rounded-full border px-2.5 py-1 text-[10px] md:inline", aiMode === "llm" ? "border-emerald-500/30 text-emerald-300" : "border-amber-500/30 text-amber-300")}>
          {aiMode === "llm" ? "LLM connected" : "AI demo mode"}
        </span>
        <div className="relative ml-auto">
          <button onClick={openNotif} className="relative rounded-lg p-2 text-slate-300 hover:bg-white/5" aria-label="Notifications">
            <Bell className="h-5 w-5" />
            {count > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-500 px-1 text-[9px] font-bold text-white">{count}</span>}
          </button>
          {showN && (
            <div className="glass absolute right-0 top-11 z-50 w-80 !bg-[#0a1020] p-3">
              <p className="mb-2 text-xs font-semibold text-slate-300">Notifications</p>
              {!notif ? <p className="p-2 text-xs text-slate-500">Loading…</p> : !notif.length ? <p className="p-2 text-xs text-slate-500">You&apos;re all caught up.</p> : (
                <div className="max-h-72 space-y-2 overflow-y-auto">
                  {notif.map((n) => (
                    <div key={n.id} className="rounded-lg bg-white/5 p-2.5">
                      <p className="text-xs font-medium text-white">{n.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{n.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        <div className="relative">
          <button onClick={() => { setShowP((s) => !s); setShowN(false); }} className="flex items-center gap-2 rounded-lg p-1 pr-2 hover:bg-white/5">
            <span className="grad-bg flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold text-white">{user.name.charAt(0).toUpperCase()}</span>
            <span className="hidden text-left leading-tight md:block">
              <span className="block max-w-32 truncate text-xs font-medium text-white">{user.name}</span>
              <span className="block text-[10px] text-slate-500">{user.role === "OFFICER" ? "Placement Officer" : user.role === "ADMIN" ? "Administrator" : "Student"}</span>
            </span>
          </button>
          {showP && (
            <div className="glass absolute right-0 top-12 z-50 w-48 !bg-[#0a1020] p-1.5">
              <p className="truncate px-2.5 py-1.5 text-[11px] text-slate-500">{user.email}</p>
              <Link href="/profile" onClick={() => setShowP(false)} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-slate-300 hover:bg-white/5"><User className="h-4 w-4" /> My Profile</Link>
              <Link href="/settings" onClick={() => setShowP(false)} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-slate-300 hover:bg-white/5"><Settings className="h-4 w-4" /> Settings</Link>
              <button onClick={onLogout} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-red-300 hover:bg-white/5"><LogOut className="h-4 w-4" /> Log out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
