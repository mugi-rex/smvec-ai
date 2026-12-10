import { route } from "@/lib/api";

type Remotive = { jobs?: { id: number; url: string; title: string; company_name: string; category: string; job_type: string; publication_date: string; candidate_required_location: string; salary: string; tags?: string[] }[] };

/** Live remote jobs from the public Remotive API (https://remotive.com/api/remote-jobs). Salary is shown only if the source provides it. */
export const GET = route({}, async (req) => {
  const q = new URL(req.url).searchParams.get("q")?.slice(0, 60) ?? "";
  try {
    const url = `https://remotive.com/api/remote-jobs?limit=40${q ? `&search=${encodeURIComponent(q)}` : "&category=software-dev"}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000), next: { revalidate: 1800 } });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as Remotive;
    const jobs = (data.jobs ?? []).slice(0, 40).map((j) => ({
      externalId: `remotive-${j.id}`, title: j.title, company: j.company_name, location: j.candidate_required_location || "Worldwide",
      mode: "remote", type: /intern/i.test(j.title) ? "internship" : /junior|graduate|entry|trainee|fresher/i.test(j.title) ? "fresher" : "experienced",
      skills: (j.tags ?? []).slice(0, 6), salary: j.salary || null, deadline: null, url: j.url, source: "Remotive (live)", postedAt: j.publication_date,
    }));
    return { jobs, source: "Remotive public API", fetchedAt: new Date().toISOString() };
  } catch {
    return { jobs: [], error: "The live job source is currently unreachable from this server. Sample listings and manual tracking still work.", source: "Remotive public API" };
  }
});
