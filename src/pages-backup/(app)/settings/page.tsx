"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, download, useApi } from "@/lib/client";
import { Badge, Btn, Card, Notice, PageHeader, SectionTitle, Spinner } from "@/components/ui";

export default function SettingsPage() {
  const router = useRouter();
  const me = useApi<{ user: { name: string; email: string; role: string }; aiMode: string }>("/api/me");
  const [msg, setMsg] = useState<string | null>(null);
  if (me.loading || !me.data) return <Spinner />;

  async function del(scope: string, text: string) {
    if (!confirm(text)) return;
    await api(`/api/profile?scope=${scope}`, { method: "DELETE" });
    if (scope === "account") { router.push("/"); router.refresh(); return; }
    setMsg("Done. Your selected data has been permanently deleted.");
  }
  async function exportData() {
    const [profile, resumes, rm, iv, apps] = await Promise.all([api("/api/profile"), api("/api/resumes"), api("/api/roadmap"), api("/api/interview"), api("/api/applications")]);
    download("my-smvec-ai-data.json", JSON.stringify({ exportedAt: new Date().toISOString(), profile, resumes, roadmap: rm, interviews: iv, applications: apps }, null, 2), "application/json");
  }
  const student = me.data.user.role === "STUDENT";
  return (
    <div>
      <PageHeader title="Settings" subtitle="Privacy, data control and system status." />
      {msg && <div className="mb-4"><Notice>{msg}</Notice></div>}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-2"><SectionTitle>Account</SectionTitle><p className="text-sm text-slate-300">{me.data.user.name}</p><p className="text-sm text-slate-500">{me.data.user.email}</p><Badge tone="blue">{me.data.user.role}</Badge></Card>
        <Card className="space-y-2"><SectionTitle>AI integration status</SectionTitle>
          <p className="text-sm text-slate-300">{me.data.aiMode === "llm" ? <Badge tone="green">LLM connected</Badge> : <Badge tone="amber">Demo mode</Badge>}</p>
          <p className="text-xs text-slate-500">{me.data.aiMode === "llm" ? "The AI mentor and interview summaries use the configured OpenAI-compatible model through the secure backend. API keys are never exposed to the browser." : "No LLM key is configured. Resume parsing, scoring, roadmaps and mock-interview evaluation run on SMVEC AI's built-in transparent heuristics; the mentor uses rule-based replies. Set OPENAI_API_KEY on the server to enable LLM features."}</p></Card>
        <Card className="space-y-3 lg:col-span-2"><SectionTitle>Your data</SectionTitle>
          <p className="text-sm text-slate-400">You control your information. Resumes are stored privately and only used for your analyses. Placement officers see only fields you choose to share — never your resume text.</p>
          <div className="flex flex-wrap gap-2">
            <Btn variant="outline" onClick={exportData}>Export my data (JSON)</Btn>
            {student && <Btn variant="danger" onClick={() => del("resumes", "Delete all your resumes and ATS reports?")}>Delete my resumes</Btn>}
            <Btn variant="danger" onClick={() => del("activity", "Delete roadmap, interviews, applications and notifications?")}>Delete my activity data</Btn>
            <Btn variant="danger" onClick={() => del("account", "Permanently delete your account and ALL associated data? This cannot be undone.")}>Delete my account</Btn>
          </div>
        </Card>
        <Card className="lg:col-span-2"><SectionTitle>Responsible AI</SectionTitle>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-400"><li>ATS and readiness scores are estimates and decision support — not hiring guarantees.</li><li>No protected personal characteristics are used to score or rank candidates.</li><li>Officer filtering never auto-rejects; every shortlist decision is made by a human and recorded.</li><li>Simulated or sample data is always labelled DEMO / SAMPLE.</li></ul></Card>
      </div>
    </div>
  );
}
