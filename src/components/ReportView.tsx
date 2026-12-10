"use client";
import { Download } from "lucide-react";
import { download } from "@/lib/client";
import { Badge, Bar, Btn, Card, Chips, Notice, ScoreRing, SectionTitle } from "./ui";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type AnyReport = Record<string, any>;

export function reportToText(r: AnyReport): string {
  const L: string[] = [];
  const list = (t: string, a?: string[]) => a?.length && L.push("", t, ...a.map((x) => ` - ${x}`));
  L.push("SMVEC AI — Resume Analysis Report", "=".repeat(40));
  if (r.kind === "company") {
    L.push(`Target: ${r.company ?? "General"} – ${r.role}`, `Compatibility: ${r.compatibility}/100 (estimate)`, `Skill coverage: ${r.skillCoverage}%   Keyword match: ${r.keywordMatchPercent}%`);
    list("Why this score", r.explanation);
    list("Matching skills", r.matching?.map((m: any) => m.name));
    list("Weak skills", r.weakSkills?.map((m: any) => m.name));
    list("Missing skills", r.missingSkills?.map((m: any) => m.name));
    list("Missing keywords", r.missingKeywords);
    L.push("", `Education (${r.education?.score}/100): ${r.education?.note}`, `Project relevance (${r.projectRelevance?.score}/100): ${r.projectRelevance?.note}`, `Experience (${r.experience?.score}/100)`);
    list("Experience gaps", r.experience?.gaps);
    list("Improvement suggestions", r.suggestions);
    list("Recommended projects", r.recommendedProjects);
    list("Recommended certifications", r.recommendedCerts);
  } else {
    L.push(`Overall ATS score: ${r.overall}/100 (estimate)`, `Keyword match vs ${r.referenceRole}: ${r.keywordMatchPercent}%`, "", "Dimension scores:", ...Object.entries(r.dimensions ?? {}).map(([k, v]) => ` - ${r.labels?.[k] ?? k}: ${v}`));
    list("Strong sections", r.strong?.map((s: any) => s.section));
    list("Weak sections", r.weak?.map((s: any) => `${s.section}: ${s.note}`));
    list("Missing keywords", r.missingKeywords);
    list("Formatting suggestions", r.formattingSuggestions);
    list("Improvement recommendations", r.recommendations);
  }
  L.push("", "Suggested professional summary:", r.summarySuggestion ?? "", "", "DISCLAIMER: " + (r.disclaimer ?? ""));
  return L.join("\n");
}

export function DownloadReport({ report, name }: { report: AnyReport; name: string }) {
  return (
    <div className="flex gap-2">
      <Btn variant="outline" onClick={() => download(`${name}.txt`, reportToText(report))}><Download className="h-4 w-4" /> Report (.txt)</Btn>
      <Btn variant="outline" onClick={() => download(`${name}.json`, JSON.stringify(report, null, 2), "application/json")}>JSON</Btn>
    </div>
  );
}

export function ReportView({ report }: { report: AnyReport }) {
  const r = report;
  if (r.kind === "company") return <CompanyReport r={r} />;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="flex flex-col items-center justify-center">
          <ScoreRing value={r.overall} size={140} label="Overall ATS score (estimate)" sub="/ 100" />
          <p className="mt-3 text-center text-xs text-slate-500">Keyword match vs. best-fit role ({r.referenceRole}): <span className="text-slate-300">{r.keywordMatchPercent}%</span></p>
        </Card>
        <Card className="space-y-3 lg:col-span-2">
          <SectionTitle>Score breakdown</SectionTitle>
          {Object.entries(r.dimensions).map(([k, v]) => <Bar key={k} label={r.labels?.[k] ?? k} value={v as number} right={`${v}/100`} />)}
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card><SectionTitle>Strong sections</SectionTitle>{r.strong?.length ? <ul className="space-y-1.5 text-sm text-slate-300">{r.strong.map((s: any) => <li key={s.section}><Badge tone="green">{s.score}</Badge> {s.section}</li>)}</ul> : <p className="text-sm text-slate-500">No section scored above 70 yet.</p>}</Card>
        <Card><SectionTitle>Weak sections</SectionTitle>{r.weak?.length ? <ul className="space-y-2 text-sm text-slate-300">{r.weak.map((s: any) => <li key={s.section}><Badge tone="red">{s.score}</Badge> <b className="text-slate-200">{s.section}</b><br /><span className="text-xs text-slate-500">{s.note}</span></li>)}</ul> : <p className="text-sm text-slate-500">No weak sections detected.</p>}</Card>
        <Card><SectionTitle>Missing keywords</SectionTitle><Chips items={r.missingKeywords ?? []} tone="amber" /><p className="mt-3 text-xs text-slate-500">Matched: </p><Chips items={r.matchedKeywords ?? []} tone="green" /></Card>
        <Card><SectionTitle>Best-fit roles (skills based)</SectionTitle><div className="space-y-2">{r.bestFitRoles?.map((b: any) => <Bar key={b.role} label={b.role} value={b.match} />)}</div></Card>
        <Card><SectionTitle>Formatting suggestions</SectionTitle><ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-300">{r.formattingSuggestions?.map((s: string) => <li key={s}>{s}</li>)}</ul></Card>
        <Card><SectionTitle>Improvement recommendations</SectionTitle><ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-300">{r.recommendations?.map((s: string) => <li key={s}>{s}</li>)}</ul></Card>
      </div>
      <Card><SectionTitle>Suggested professional summary</SectionTitle><p className="rounded-lg bg-white/5 p-3 text-sm text-slate-300">{r.summarySuggestion}</p></Card>
      <Notice tone="amber">{r.disclaimer}</Notice>
    </div>
  );
}

function CompanyReport({ r }: { r: AnyReport }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="flex flex-col items-center justify-center text-center">
          <p className="mb-2 text-sm text-slate-400">{r.company ?? "General"} · {r.role}</p>
          <ScoreRing value={r.compatibility} size={150} label="Resume compatibility (estimate)" sub="/ 100" />
          {r.jdUsed ? <Badge tone="green">Job description used</Badge> : <Badge tone="slate">Role template only</Badge>}
        </Card>
        <Card className="space-y-3 lg:col-span-2">
          <SectionTitle>Why this score</SectionTitle>
          <ul className="space-y-2 text-sm text-slate-300">{r.explanation.map((e: string) => <li key={e} className="rounded-lg bg-white/5 p-2.5">{e}</li>)}</ul>
          <div className="grid gap-3 pt-1 sm:grid-cols-2">
            <Bar label="Skill coverage" value={r.skillCoverage} />
            <Bar label="Keyword match" value={r.keywordMatchPercent} />
            <Bar label="Project relevance" value={r.projectRelevance.score} />
            <Bar label="Education compatibility" value={r.education.score} />
            <Bar label="Experience" value={r.experience.score} />
            <Bar label="General ATS quality" value={r.generic.overall} />
          </div>
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card><SectionTitle>Matching skills</SectionTitle><Chips items={r.matching.map((m: any) => m.name)} tone="green" /></Card>
        <Card><SectionTitle>Weak (present, shallow)</SectionTitle><Chips items={r.weakSkills.map((m: any) => m.name)} tone="amber" /></Card>
        <Card><SectionTitle>Missing technical skills</SectionTitle><Chips items={r.missingSkills.map((m: any) => m.name)} tone="red" /></Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card><SectionTitle>Missing keywords</SectionTitle><Chips items={r.missingKeywords} tone="amber" /></Card>
        <Card><SectionTitle>Education compatibility</SectionTitle><p className="text-sm text-slate-300">{r.education.note}</p></Card>
        <Card><SectionTitle>Project relevance</SectionTitle><p className="text-sm text-slate-300">{r.projectRelevance.note}</p>{r.projectRelevance.relevantProjects.length > 0 && <ul className="mt-2 list-disc pl-5 text-xs text-slate-400">{r.projectRelevance.relevantProjects.map((p: string) => <li key={p}>{p}</li>)}</ul>}</Card>
        <Card><SectionTitle>Experience gaps</SectionTitle>{r.experience.gaps.length ? <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">{r.experience.gaps.map((g: string) => <li key={g}>{g}</li>)}</ul> : <p className="text-sm text-slate-500">No major gaps detected.</p>}</Card>
        <Card><SectionTitle>Resume improvement suggestions</SectionTitle><ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-300">{r.suggestions.map((s: string) => <li key={s}>{s}</li>)}</ul></Card>
        <Card><SectionTitle>Recommended projects & certifications</SectionTitle><ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-300">{r.recommendedProjects.map((s: string) => <li key={s}>{s}</li>)}</ul><div className="mt-3"><Chips items={r.recommendedCerts} tone="violet" /></div></Card>
      </div>
      <Card><SectionTitle>Suggested professional summary</SectionTitle><p className="rounded-lg bg-white/5 p-3 text-sm text-slate-300">{r.summarySuggestion}</p></Card>
      {r.meta?.urlNote && <Notice tone="amber">{r.meta.urlNote}</Notice>}
      <Notice tone="amber">{r.disclaimer}</Notice>
    </div>
  );
}
