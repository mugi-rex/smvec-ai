"use client";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Award, Banknote, Building2, GraduationCap, Percent, Users } from "lucide-react";
import { useApi } from "@/lib/client";
import { Card, ChartTip, COLORS, DemoBadge, ErrorBox, Field, inputCls, Notice, PageHeader, SectionTitle, Spinner, Stat } from "@/components/ui";

type Rec = { id: number; company: string; role: string; academicYear: string; departmentCode: string; selected: number; avgPackage: number | null; highestPackage: number | null; skills: string[]; isDemo: boolean };
type St = { departmentCode: string; academicYear: string; registered: number; eligible: number; isDemo: boolean };

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

export default function InsightsPage() {
  const { data, loading, error } = useApi<{ records: Rec[]; stats: St[]; departments: { code: string; name: string }[] }>("/api/placements");
  const [f, setF] = useState({ year: "All", dept: "All", company: "All", role: "All" });

  const d = useMemo(() => {
    if (!data) return null;
    const recs = data.records.filter((r) => (f.year === "All" || r.academicYear === f.year) && (f.dept === "All" || r.departmentCode === f.dept) && (f.company === "All" || r.company === f.company) && (f.role === "All" || r.role === f.role));
    const stats = data.stats.filter((s) => (f.year === "All" || s.academicYear === f.year) && (f.dept === "All" || s.departmentCode === f.dept));
    const placed = sum(recs.map((r) => r.selected));
    const registered = sum(stats.map((s) => s.registered));
    const eligible = sum(stats.map((s) => s.eligible));
    const avgPkg = placed ? sum(recs.map((r) => (r.avgPackage ?? 0) * r.selected)) / placed : 0;
    const years = Array.from(new Set(data.records.map((r) => r.academicYear))).sort();
    const trend = years.filter((y) => f.year === "All" || y === f.year).map((y) => {
      const p = sum(recs.filter((r) => r.academicYear === y).map((r) => r.selected));
      const e = sum(data.stats.filter((s) => s.academicYear === y && (f.dept === "All" || s.departmentCode === f.dept)).map((s) => s.eligible));
      return { year: y, Placed: p, Eligible: e, "Placement %": e ? Math.round((p / e) * 100) : 0 };
    });
    const byDept = data.departments.filter((x) => f.dept === "All" || x.code === f.dept).map((x) => ({ dept: x.code, Placed: sum(recs.filter((r) => r.departmentCode === x.code).map((r) => r.selected)), Eligible: sum(stats.filter((s) => s.departmentCode === x.code).map((s) => s.eligible)) }));
    const comp = Object.entries(recs.reduce<Record<string, number>>((m, r) => ((m[r.company] = (m[r.company] ?? 0) + r.selected), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([company, Selected]) => ({ company, Selected }));
    const buckets = [["< 3.5", 0, 3.5], ["3.5–5", 3.5, 5], ["5–8", 5, 8], ["8–12", 8, 12], ["12+", 12, 1e9]] as const;
    const dist = buckets.map(([label, lo, hi]) => ({ range: `${label} LPA`, Students: sum(recs.filter((r) => (r.avgPackage ?? 0) >= lo && (r.avgPackage ?? 0) < hi).map((r) => r.selected)) }));
    const roles = Object.entries(recs.reduce<Record<string, number>>((m, r) => ((m[r.role] = (m[r.role] ?? 0) + r.selected), m), {})).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
    const skillTotals: Record<string, number> = {};
    recs.forEach((r) => r.skills.forEach((s) => (skillTotals[s] = (skillTotals[s] ?? 0) + r.selected)));
    const topSkills = Object.entries(skillTotals).sort((a, b) => b[1] - a[1]).slice(0, 5).map((x) => x[0]);
    const skillTrend = years.filter((y) => f.year === "All" || y === f.year).map((y) => ({ year: y, ...Object.fromEntries(topSkills.map((s) => [s, sum(recs.filter((r) => r.academicYear === y && r.skills.includes(s)).map((r) => r.selected))])) }));
    return { recs, placed, registered, eligible, avgPkg, high: Math.max(0, ...recs.map((r) => r.highestPackage ?? 0)), companies: new Set(recs.map((r) => r.company)).size, trend, byDept, comp, dist, roles, topSkills, skillTrend, demo: recs.some((r) => r.isDemo), years, allCompanies: Array.from(new Set(data.records.map((r) => r.company))).sort(), allRoles: Array.from(new Set(data.records.map((r) => r.role))).sort() };
  }, [data, f]);

  if (loading) return <Spinner />;
  if (error || !d || !data) return <ErrorBox>{error ?? "No data"}</ErrorBox>;
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));

  return (
    <div>
      <PageHeader title="Placement Intelligence Dashboard" subtitle="Interactive analytics over placement records. All charts respond to the filters." actions={d.demo ? <DemoBadge /> : undefined} />
      {d.demo && <div className="mb-4"><Notice tone="amber"><b>DEMO DATA.</b> The statistics shown here are fictional sample figures for demonstration — they are not real SMVEC placement records. Placement officers can import verified records from Placement Records.</Notice></div>}
      <Card className="mb-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Academic year"><select className={inputCls} value={f.year} onChange={(e) => set("year", e.target.value)}><option>All</option>{d.years.map((y) => <option key={y}>{y}</option>)}</select></Field>
          <Field label="Department / branch"><select className={inputCls} value={f.dept} onChange={(e) => set("dept", e.target.value)}><option>All</option>{data.departments.map((x) => <option key={x.code} value={x.code}>{x.code} – {x.name}</option>)}</select></Field>
          <Field label="Company"><select className={inputCls} value={f.company} onChange={(e) => set("company", e.target.value)}><option>All</option>{d.allCompanies.map((y) => <option key={y}>{y}</option>)}</select></Field>
          <Field label="Job role"><select className={inputCls} value={f.role} onChange={(e) => set("role", e.target.value)}><option>All</option>{d.allRoles.map((y) => <option key={y}>{y}</option>)}</select></Field>
        </div>
      </Card>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Registered students" value={d.registered.toLocaleString()} icon={<Users className="h-4 w-4" />} />
        <Stat label="Eligible students" value={d.eligible.toLocaleString()} icon={<GraduationCap className="h-4 w-4" />} />
        <Stat label="Students placed" value={d.placed.toLocaleString()} sub="Offers received (selections)" icon={<Award className="h-4 w-4" />} />
        <Stat label="Placement %" value={d.eligible ? `${Math.round((d.placed / d.eligible) * 100)}%` : "—"} sub="placed ÷ eligible" icon={<Percent className="h-4 w-4" />} />
        <Stat label="Average package" value={d.avgPkg ? `${d.avgPkg.toFixed(1)} LPA` : "—"} sub="weighted by selections" icon={<Banknote className="h-4 w-4" />} />
        <Stat label="Highest package" value={d.high ? `${d.high.toFixed(1)} LPA` : "—"} icon={<Banknote className="h-4 w-4" />} />
        <Stat label="Companies visited" value={d.companies} icon={<Building2 className="h-4 w-4" />} />
        <Stat label="Records in view" value={d.recs.length} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card><SectionTitle>Year-wise placement trend</SectionTitle><div className="h-72"><ResponsiveContainer><ComposedChart data={d.trend}><CartesianGrid stroke="rgba(255,255,255,0.06)" /><XAxis dataKey="year" /><YAxis yAxisId="l" /><YAxis yAxisId="r" orientation="right" unit="%" domain={[0, 100]} /><Tooltip {...ChartTip} /><Legend /><Bar yAxisId="l" dataKey="Eligible" fill="#334155" radius={[4, 4, 0, 0]} /><Bar yAxisId="l" dataKey="Placed" fill="#3b82f6" radius={[4, 4, 0, 0]} /><Line yAxisId="r" dataKey="Placement %" stroke="#22d3ee" strokeWidth={2} /></ComposedChart></ResponsiveContainer></div></Card>
        <Card><SectionTitle>Department-wise comparison</SectionTitle><div className="h-72"><ResponsiveContainer><BarChart data={d.byDept}><CartesianGrid stroke="rgba(255,255,255,0.06)" /><XAxis dataKey="dept" /><YAxis /><Tooltip {...ChartTip} /><Legend /><Bar dataKey="Eligible" fill="#334155" radius={[4, 4, 0, 0]} /><Bar dataKey="Placed" fill="#8b5cf6" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>
        <Card><SectionTitle>Company recruitment statistics (top 10)</SectionTitle><div className="h-72"><ResponsiveContainer><BarChart data={d.comp} layout="vertical" margin={{ left: 40 }}><CartesianGrid stroke="rgba(255,255,255,0.06)" /><XAxis type="number" /><YAxis type="category" dataKey="company" width={150} tick={{ fontSize: 10 }} /><Tooltip {...ChartTip} /><Bar dataKey="Selected" fill="#22d3ee" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></div></Card>
        <Card><SectionTitle>Package distribution</SectionTitle><div className="h-72"><ResponsiveContainer><BarChart data={d.dist}><CartesianGrid stroke="rgba(255,255,255,0.06)" /><XAxis dataKey="range" /><YAxis /><Tooltip {...ChartTip} /><Bar dataKey="Students" fill="#10b981" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>
        <Card><SectionTitle>Job-role distribution</SectionTitle><div className="h-72"><ResponsiveContainer><PieChart><Pie data={d.roles} dataKey="value" nameKey="name" outerRadius={95} label={(e) => `${e.name}`} labelLine={false} fontSize={10}>{d.roles.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip {...ChartTip} /></PieChart></ResponsiveContainer></div></Card>
        <Card><SectionTitle hint="skills listed in records, weighted by selections">Skill demand trends</SectionTitle><div className="h-72"><ResponsiveContainer><LineChart data={d.skillTrend}><CartesianGrid stroke="rgba(255,255,255,0.06)" /><XAxis dataKey="year" /><YAxis /><Tooltip {...ChartTip} /><Legend />{d.topSkills.map((s, i) => <Line key={s} dataKey={s} stroke={COLORS[i]} strokeWidth={2} />)}</LineChart></ResponsiveContainer></div></Card>
      </div>
    </div>
  );
}
