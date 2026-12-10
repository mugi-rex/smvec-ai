import { route } from "@/lib/api";
import { RADAR_LAST_REVIEWED, TRENDS } from "@/lib/radar-data";

type HN = { hits?: { objectID: string; title: string; url: string | null; points: number; created_at: string }[] };
type GH = { items?: { id: number; full_name: string; html_url: string; description: string | null; language: string | null; stargazers_count: number }[] };

async function safe<T>(url: string, headers: Record<string, string> = {}): Promise<T | null> {
  try {
    const r = await fetch(url, { headers: { "User-Agent": "SMVEC-AI-Radar", ...headers }, signal: AbortSignal.timeout(7000), next: { revalidate: 3600 } });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

export const GET = route({}, async () => {
  const since = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const [hn, gh] = await Promise.all([
    safe<HN>("https://hn.algolia.com/api/v1/search?query=software%20engineering%20OR%20AI%20OR%20cloud&tags=story&hitsPerPage=10"),
    safe<GH>(`https://api.github.com/search/repositories?q=created:%3E${since}&sort=stars&order=desc&per_page=8`, { Accept: "application/vnd.github+json" }),
  ]);
  return {
    trends: TRENDS,
    lastReviewed: RADAR_LAST_REVIEWED,
    news: hn?.hits?.filter((h) => h.url).map((h) => ({ id: h.objectID, title: h.title, url: h.url, points: h.points, date: h.created_at })) ?? null,
    repos: gh?.items?.map((r) => ({ id: r.id, name: r.full_name, url: r.html_url, description: r.description, language: r.language, stars: r.stargazers_count })) ?? null,
    sources: { news: "Hacker News (Algolia API)", repos: "GitHub Search API – most-starred repositories created in the last 30 days" },
    fetchedAt: new Date().toISOString(),
  };
});
