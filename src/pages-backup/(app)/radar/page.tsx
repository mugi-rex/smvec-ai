"use client";
import { useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { useApi } from "@/lib/client";
import type { Trend } from "@/lib/radar-data";
import { Badge, Btn, Card, Chips, Empty, ErrorBox, Notice, PageHeader, SectionTitle, Spinner } from "@/components/ui";

type R = { trends: Trend[]; lastReviewed: string; news: { id: string; title: string; url: string; points: number; date: string }[] | null; repos: { id: number; name: string; url: string; description: string | null; language: string | null; stars: number }[] | null; sources: { news: string; repos: string }; fetchedAt: string };

export default function RadarPage() {
  const { data, loading, error } = useApi<R>("/api/radar");
  const [cat, setCat] = useState("All");
  const [open, setOpen] = useState<string | null>(null);
  if (loading) return <Spinner label="Fetching live signals…" />;
  if (error || !data) return <ErrorBox>{error ?? "Failed"}</ErrorBox>;
  const cats = ["All", ...Array.from(new Set(data.trends.map((t) => t.category)))];
  const list = data.trends.filter((t) => cat === "All" || t.category === cat);
  return (
    <div>
      <PageHeader title="Live Industry & Skill Radar" subtitle="What is trending, why it matters, who uses it and what to learn. Editorial snapshot plus live news and open-source signals." />
      <Notice><b>Transparency:</b> the trend cards are a qualitative editorial snapshot (last reviewed {data.lastReviewed}) with source links — they contain no invented statistics. The news and repository panels below are fetched live when the sources are reachable.</Notice>
      <div className="my-5 flex flex-wrap gap-1.5">{cats.map((c) => <button key={c} onClick={() => setCat(c)} className={`rounded-full border px-3 py-1 text-xs ${cat === c ? "border-blue-400/60 bg-blue-500/20 text-white" : "border-white/10 text-slate-400"}`}>{c}</button>)}</div>
      <div className="grid gap-4 lg:grid-cols-2">
        {list.map((t) => (
          <Card key={t.id} hover>
            <div className="flex items-start justify-between gap-2"><h3 className="font-semibold text-white">{t.title}</h3><Badge tone="violet">{t.category}</Badge></div>
            <p className="mt-2 text-sm text-slate-300">{t.summary}</p>
            <button onClick={() => setOpen(open === t.id ? null : t.id)} className="mt-3 text-xs text-blue-300 hover:underline">{open === t.id ? "Hide details" : "Why it matters · Who uses it · What to learn"}</button>
            {open === t.id && (
              <div className="mt-3 space-y-3 border-t border-white/10 pt-3 text-sm">
                <div><p className="text-xs font-semibold text-slate-400">Why is it important?</p><p className="text-slate-300">{t.why}</p></div>
                <div><p className="mb-1 text-xs font-semibold text-slate-400">Companies that use it</p><Chips items={t.companies} tone="blue" /></div>
                <div><p className="mb-1 text-xs font-semibold text-slate-400">Job roles that need it</p><Chips items={t.roles} tone="cyan" /></div>
                <div><p className="mb-1 text-xs font-semibold text-slate-400">What should I learn?</p><Chips items={t.learn} tone="green" /></div>
                <div><p className="mb-1 text-xs font-semibold text-slate-400">Resources</p><ul className="space-y-1">{t.resources.map((r) => <li key={r.url}><a className="text-blue-300 hover:underline" href={r.url} target="_blank" rel="noreferrer">{r.title} <ExternalLink className="inline h-3 w-3" /></a></li>)}</ul></div>
                <div className="flex flex-wrap gap-2"><Link href={`/roadmap?role=${encodeURIComponent(t.roles[0])}`}><Btn variant="outline">Add to my roadmap</Btn></Link></div>
              </div>
            )}
            <p className="mt-3 text-[11px] text-slate-500">Source: <a href={t.source.url} target="_blank" rel="noreferrer" className="text-blue-300 hover:underline">{t.source.title}</a> · reviewed {data.lastReviewed}</p>
          </Card>
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card><SectionTitle hint={data.sources.news}>Technology news (live)</SectionTitle>
          {data.news?.length ? <ul className="space-y-2">{data.news.map((n) => <li key={n.id} className="rounded-lg bg-white/5 p-2.5"><a href={n.url} target="_blank" rel="noreferrer" className="text-sm text-slate-200 hover:text-white hover:underline">{n.title}</a><p className="text-[11px] text-slate-500">{new Date(n.date).toLocaleDateString()} · {n.points} points</p></li>)}</ul> : <Empty title="Live news is unavailable right now" hint="The source could not be reached from the server. Try again later." />}</Card>
        <Card><SectionTitle hint="GitHub Search API · last 30 days">New open-source repos gaining traction (live)</SectionTitle>
          {data.repos?.length ? <ul className="space-y-2">{data.repos.map((r) => <li key={r.id} className="rounded-lg bg-white/5 p-2.5"><div className="flex items-center justify-between gap-2"><a href={r.url} target="_blank" rel="noreferrer" className="truncate text-sm text-slate-200 hover:underline">{r.name}</a>{r.language && <Badge tone="cyan">{r.language}</Badge>}</div><p className="line-clamp-1 text-[11px] text-slate-500">{r.description ?? "—"} · ★ {r.stars.toLocaleString()}</p></li>)}</ul> : <Empty title="Live repository data is unavailable right now" hint="GitHub rate limits or network restrictions may apply." />}</Card>
      </div>
      <p className="mt-3 text-[11px] text-slate-600">Live data fetched {new Date(data.fetchedAt).toLocaleString()}.</p>
    </div>
  );
}
