"use client";
import Link from "next/link";
import { ExternalLink, Trash2 } from "lucide-react";
import { api, useApi } from "@/lib/client";
import { STATUSES } from "@/lib/constants";
import { Badge, Btn, Card, Empty, ErrorBox, inputCls, PageHeader, SampleBadge, Spinner } from "@/components/ui";

type App = { id: number; status: string; notes: string | null; updatedAt: string; job: { id: number; title: string; company: string; url: string; location: string; isSample: boolean; type: string } };
const tone: Record<string, "slate" | "blue" | "violet" | "cyan" | "amber" | "green" | "red"> = { Interested: "slate", Saved: "blue", Applied: "violet", Assessment: "cyan", Interview: "amber", Selected: "green", "Not Selected": "red" };

export default function TrackerPage() {
  const { data, loading, error, setData } = useApi<{ applications: App[] }>("/api/applications");
  if (loading) return <Spinner />;
  if (error || !data) return <ErrorBox>{error ?? "Failed"}</ErrorBox>;
  const apps = data.applications;
  const upd = async (id: number, body: { status?: string; notes?: string }) => setData(await api("/api/applications", { method: "PATCH", json: { id, ...body } }));
  const del = async (id: number) => { if (confirm("Remove from tracker?")) setData(await api(`/api/applications?id=${id}`, { method: "DELETE" })); };

  return (
    <div>
      <PageHeader title="Application Tracker" subtitle="Track every opportunity from interest to offer. Status changes are saved automatically." actions={<Link href="/jobs"><Btn>Find opportunities</Btn></Link>} />
      {!apps.length ? <Empty title="No applications tracked yet" hint="Save or apply to opportunities from Off-Campus Opportunities and they will appear here." action={<Link href="/jobs"><Btn>Browse opportunities</Btn></Link>} /> : (
        <div className="grid gap-4 overflow-x-auto pb-4 md:grid-cols-2 xl:grid-cols-4">
          {STATUSES.map((s) => {
            const col = apps.filter((a) => a.status === s);
            return (
              <div key={s} className="min-w-64">
                <div className="mb-2 flex items-center justify-between"><Badge tone={tone[s]}>{s}</Badge><span className="text-xs text-slate-500">{col.length}</span></div>
                <div className="space-y-3">
                  {col.map((a) => (
                    <Card key={a.id} className="!p-3">
                      <p className="text-sm font-medium text-white">{a.job.title}</p>
                      <p className="text-xs text-slate-400">{a.job.company} · {a.job.location}</p>
                      {a.job.isSample && <div className="mt-1"><SampleBadge /></div>}
                      <select className={`${inputCls} mt-2 !py-1 text-xs`} value={a.status} onChange={(e) => upd(a.id, { status: e.target.value })}>{STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
                      <textarea className={`${inputCls} mt-2 !py-1 text-xs`} rows={2} placeholder="Notes…" defaultValue={a.notes ?? ""} onBlur={(e) => e.target.value !== (a.notes ?? "") && upd(a.id, { notes: e.target.value })} />
                      <div className="mt-2 flex items-center justify-between"><a href={a.job.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-blue-300 hover:underline"><ExternalLink className="h-3 w-3" /> Link</a><button onClick={() => del(a.id)} className="text-red-300 hover:text-red-200"><Trash2 className="h-4 w-4" /></button></div>
                    </Card>
                  ))}
                  {!col.length && <div className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-600">Empty</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
