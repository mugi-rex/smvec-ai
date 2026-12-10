"use client";
import { MentorChat } from "@/components/MentorChat";
import { Card, Notice, PageHeader } from "@/components/ui";

export default function MentorPage() {
  return (
    <div>
      <PageHeader title="AI Career Mentor" subtitle="Ask about skills, companies, resumes, projects, off-campus strategy and interviews. The mentor uses your profile, skills and resume reports as context." />
      <Card className="mx-auto max-w-3xl"><div className="h-[34rem]"><MentorChat tall /></div></Card>
      <div className="mx-auto mt-4 max-w-3xl"><Notice>Your resume and profile are only used as context for your own conversations. The floating assistant button is available on every page. If no LLM key is configured, the mentor runs in labelled <b>demo mode</b> (rule-based, still personalised).</Notice></div>
    </div>
  );
}
