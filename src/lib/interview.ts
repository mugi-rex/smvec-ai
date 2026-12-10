import { jdKeywords, type Parsed, type Req } from "./analyzer";

export type Question = {
  id: string;
  category: string;
  type: "text" | "coding" | "aptitude";
  text: string;
  keywords: string[];
  answer?: string;
};

export const CATEGORIES = ["Technical", "HR", "Coding", "Aptitude", "Behavioral", "Company-specific", "Resume-based"] as const;
export const PRACTICE_LABEL = "AI-generated practice question — not an actual or leaked company question.";

const T: Record<string, [string, string[]][]> = {
  DSA: [
    ["Explain the difference between an array and a linked list. When would you choose each?", ["contiguous", "pointer", "o(1)", "o(n)", "insertion", "random access"]],
    ["How does a hash map work internally, and how are collisions handled?", ["hash function", "bucket", "collision", "chaining", "open addressing", "o(1)"]],
    ["Compare BFS and DFS. Where would you use each?", ["queue", "stack", "shortest path", "level", "recursion", "visited"]],
  ],
  "Problem Solving": [["Describe how you approach a problem you have never seen before.", ["clarify", "example", "brute force", "optimize", "edge case", "test"]]],
  Python: [["Explain lists vs tuples vs sets vs dictionaries in Python, with use cases.", ["mutable", "immutable", "unique", "key", "hash", "ordered"]], ["What are decorators and generators in Python?", ["function", "wrapper", "yield", "lazy", "iterator", "memory"]]],
  Java: [["Explain the difference between an interface and an abstract class in Java.", ["abstract", "multiple inheritance", "default", "implements", "extends", "method"]], ["How does garbage collection work in Java?", ["heap", "reachable", "gc", "generation", "memory", "jvm"]]],
  "C++": [["What is the difference between a pointer and a reference in C++?", ["address", "null", "reassign", "alias", "memory"]]],
  C: [["Explain pointers in C and how dynamic memory allocation works.", ["malloc", "free", "address", "heap", "memory leak", "dereference"]]],
  SQL: [["Explain the types of SQL joins with an example.", ["inner", "left", "right", "full", "on", "null"]], ["What is the difference between WHERE and HAVING, and what is a window function?", ["group by", "aggregate", "filter", "partition", "over", "row_number"]]],
  OOP: [["Explain the four pillars of OOP with real examples.", ["encapsulation", "abstraction", "inheritance", "polymorphism", "example"]]],
  DBMS: [["What are ACID properties and normalization? Why do they matter?", ["atomicity", "consistency", "isolation", "durability", "1nf", "redundancy"]]],
  "Operating Systems": [["Explain processes vs threads, and what a deadlock is.", ["process", "thread", "memory", "mutex", "deadlock", "context switch"]]],
  "Computer Networks": [["What happens when you type a URL into the browser and press Enter?", ["dns", "tcp", "http", "tls", "server", "render"]]],
  JavaScript: [["Explain closures, promises and the event loop in JavaScript.", ["closure", "scope", "promise", "async", "event loop", "callback"]]],
  React: [["Explain props vs state, and when does a React component re-render?", ["props", "state", "render", "hook", "virtual dom", "useeffect"]]],
  "Node.js": [["How does Node.js handle concurrency with a single thread?", ["event loop", "non-blocking", "async", "libuv", "callback"]]],
  "REST APIs": [["What makes an API RESTful? Explain HTTP methods, status codes and idempotency.", ["get", "post", "put", "status", "stateless", "idempotent"]]],
  "Machine Learning": [["Explain overfitting and how you would reduce it.", ["training", "validation", "regularization", "cross-validation", "complexity", "dropout"]], ["How would you evaluate a classification model on imbalanced data?", ["precision", "recall", "f1", "roc", "confusion matrix", "imbalance"]]],
  Statistics: [["Explain p-value, confidence interval and the difference between correlation and causation.", ["hypothesis", "null", "significance", "interval", "correlation", "causation"]]],
  AWS: [["Explain EC2, S3 and IAM and how they work together in a simple web application.", ["compute", "storage", "role", "policy", "bucket", "least privilege"]]],
  Docker: [["What problem does Docker solve? Explain images, containers and a Dockerfile.", ["image", "container", "isolation", "dockerfile", "layer", "portable"]]],
  Git: [["Explain branching, merging and rebasing in Git, and how you resolve a merge conflict.", ["branch", "merge", "rebase", "conflict", "commit", "pull request"]]],
  Excel: [["How would you use pivot tables, VLOOKUP/XLOOKUP and conditional formatting to analyse sales data?", ["pivot", "lookup", "formula", "filter", "summary", "chart"]]],
  "Power BI": [["How would you design a KPI dashboard for a business stakeholder?", ["kpi", "measure", "filter", "visual", "audience", "dax"]]],
  "Data Visualization": [["How do you choose the right chart for a dataset and message?", ["audience", "trend", "comparison", "distribution", "clarity", "story"]]],
  Cybersecurity: [["Explain the CIA triad and common web vulnerabilities such as SQL injection and XSS.", ["confidentiality", "integrity", "availability", "injection", "xss", "sanitize"]]],
  "System Design": [["How would you design a URL shortener? Discuss storage, scale and trade-offs.", ["hash", "database", "cache", "scale", "collision", "trade-off"]]],
  Linux: [["Which Linux commands do you use to troubleshoot a slow server?", ["top", "ps", "logs", "disk", "memory", "network"]]],
  Figma: [["Walk through your design process from research to a high-fidelity prototype.", ["user research", "wireframe", "prototype", "usability", "iteration", "feedback"]]],
  "Business Analysis": [["How do you gather and prioritise requirements from conflicting stakeholders?", ["stakeholder", "priorit", "requirement", "scope", "trade-off", "documentation"]]],
};

const CODING: Record<string, [string, string[]][]> = {
  Easy: [
    ["Write a function to check whether a string is a palindrome. Explain complexity.", ["two pointers", "o(n)", "case", "edge case"]],
    ["Given an array, return the indices of two numbers that add to a target. Explain your approach.", ["hash map", "o(n)", "complement", "brute force"]],
    ["Reverse a linked list iteratively. Describe the pointers you maintain.", ["prev", "next", "current", "o(n)", "pointer"]],
    ["Find the maximum element and the second maximum in an array in one pass.", ["one pass", "o(n)", "compare", "edge case"]],
  ],
  Medium: [
    ["Find the longest substring without repeating characters.", ["sliding window", "set", "hash", "o(n)"]],
    ["Detect a cycle in a linked list and find where it begins.", ["fast", "slow", "floyd", "pointer", "o(n)"]],
    ["Merge overlapping intervals. Explain sorting and complexity.", ["sort", "merge", "o(n log n)", "interval"]],
    ["Implement an LRU cache with O(1) get and put.", ["hash map", "doubly linked list", "o(1)", "evict"]],
  ],
  Hard: [
    ["Find the median of two sorted arrays in O(log(m+n)).", ["binary search", "partition", "o(log", "median"]],
    ["Given a word list, find the shortest transformation sequence from a begin word to an end word.", ["bfs", "graph", "queue", "visited", "shortest"]],
    ["Design and implement a rate limiter. Discuss algorithms and trade-offs.", ["token bucket", "sliding window", "concurrency", "trade-off", "distributed"]],
    ["Find the minimum number of coins to make an amount; discuss DP vs greedy.", ["dynamic programming", "recurrence", "memo", "o(", "greedy"]],
  ],
};

const APT: [string, string][] = [
  ["A train 150 m long passes a pole in 15 seconds. What is its speed in km/h?", "36"],
  ["If 20% of a number is 45, what is 35% of the same number?", "78.75"],
  ["A can finish a job in 12 days and B in 18 days. Working together, how many days do they need?", "7.2"],
  ["Find the next number in the series: 2, 6, 12, 20, 30, ?", "42"],
  ["The average of five numbers is 24. If one number (30) is removed, what is the new average?", "22.5"],
  ["A shopkeeper sells an item at a 20% profit. If the cost price is ₹500, what is the selling price?", "600"],
  ["How many different 3-letter arrangements can be made from the letters of the word CODE (no repetition)?", "24"],
  ["Simple interest on ₹5000 at 8% per annum for 3 years is?", "1200"],
];

const HR = [
  "Tell me about yourself.",
  "What are your key strengths and one area you are working to improve?",
  "Where do you see yourself in five years?",
  "Why should we consider you for this role?",
  "Are you comfortable relocating or working in shifts if required?",
  "Describe a situation where you learned something new quickly.",
  "What motivates you at work?",
  "Do you have any questions for us?",
];

const BEH = [
  "Tell me about a time you worked in a team and faced a disagreement. How did you resolve it?",
  "Describe a time you failed or made a mistake. What did you learn?",
  "Tell me about a time you took ownership of something beyond your assigned work.",
  "Describe a situation where you had to meet a tight deadline.",
  "Tell me about a time you had to learn a new technology to finish a project.",
  "Describe a time you received critical feedback and how you responded.",
];

const BEH_KW = ["situation", "task", "action", "result", "learned", "team", "i "];

const pick = <T,>(arr: T[], n: number) => [...arr].sort(() => Math.random() - 0.5).slice(0, n);
let seq = 0;
const mk = (category: string, text: string, keywords: string[], type: Question["type"] = "text", answer?: string): Question => ({ id: `q${Date.now().toString(36)}${seq++}`, category, type, text, keywords, answer });

export function buildQuestions(o: {
  category: string;
  difficulty: string;
  req: Req;
  parsed?: Parsed | null;
  jd?: string | null;
  process?: string[];
  topics?: string[];
  count?: number;
}): Question[] {
  const n = o.count ?? 6;
  const hard = o.difficulty === "Hard";
  const suffix = hard ? " Also discuss trade-offs, edge cases and how it behaves at scale." : o.difficulty === "Easy" ? "" : " Include a short example.";
  const extraKw = hard ? ["trade-off", "edge case"] : [];
  const company = o.req.company ?? "this company";
  const reqSkills = o.req.skills.map((s) => s.name);

  const technical = (): Question[] => {
    const pool: Question[] = [];
    for (const s of reqSkills) for (const [q, kw] of T[s] ?? []) pool.push(mk("Technical", q + suffix, [...kw, ...extraKw]));
    if (pool.length < n) for (const s of reqSkills.slice(0, 6)) if (!T[s]) pool.push(mk("Technical", `Explain ${s} to a beginner and describe how it is used in a ${o.req.role} role.${suffix}`, [s.toLowerCase(), "example", "use case", ...extraKw]));
    return pick(pool, n);
  };
  const coding = () => pick(CODING[o.difficulty] ?? CODING.Medium, Math.min(n, 4)).map(([q, kw]) => mk("Coding", q, kw, "coding"));
  const aptitude = () => pick(APT, n).map(([q, a]) => mk("Aptitude", q, [a], "aptitude", a));
  const hr = () => [mk("HR", `Why do you want to work at ${company} as a ${o.req.role}?`, [company.toLowerCase(), "role", "learn", "contribute", "skills"]), ...pick(HR, n - 1).map((q) => mk("HR", q, ["example", "skills", "learn", "team", "goal"]))];
  const behavioral = () => pick(BEH, n).map((q) => mk("Behavioral", q, BEH_KW));
  const resumeBased = (): Question[] => {
    const p = o.parsed;
    const qs: Question[] = [];
    if (!p) return [mk("Resume-based", "No resume available — upload one in Resume Analyzer for personalised questions. Meanwhile: walk me through your best project.", ["problem", "approach", "technology", "result"])];
    p.projects.slice(0, 3).forEach((t) => qs.push(mk("Resume-based", `Walk me through your project “${t}”: the problem, your role, the tech stack, and the hardest challenge.`, ["problem", "role", "technology", "challenge", "result", "learned"])));
    p.skills.slice(0, 3).forEach((s) => qs.push(mk("Resume-based", `Your resume lists ${s.name}. Describe a concrete situation where you used it and what you would improve.`, [s.name.toLowerCase(), "project", "used", "improve"])));
    p.internships.slice(0, 1).forEach((t) => qs.push(mk("Resume-based", `Tell me about this experience: “${t.slice(0, 90)}”. What did you deliver?`, ["responsib", "delivered", "result", "team", "learned"])));
    p.achievements.slice(0, 1).forEach((t) => qs.push(mk("Resume-based", `You mention “${t.slice(0, 90)}”. What did it take to achieve this?`, ["effort", "result", "learned", "team"])));
    qs.push(mk("Resume-based", `Which skill needed for ${o.req.role} is weakest on your resume, and what is your plan to close it?`, ["plan", "learn", "project", "time"]));
    return pick(qs, n);
  };
  const companySpecific = (): Question[] => {
    const qs: Question[] = [mk("Company-specific", `Why ${company}, and what do you know about its products, culture and the ${o.req.role} role?`, [company.toLowerCase(), "product", "culture", "role", "learn"])];
    (o.process ?? []).slice(0, 2).forEach((st) => qs.push(mk("Company-specific", `The process for ${company} includes “${st}”. How are you preparing for this stage?`, ["practice", "plan", "mock", "revise", "time"])));
    (o.topics ?? []).slice(0, 3).forEach((t) => qs.push(mk("Company-specific", `Prepare a short answer on: ${t}.`, t.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 4))));
    if (o.jd && o.jd.length > 60) {
      const kws = jdKeywords(o.jd, 6);
      qs.push(mk("Company-specific", `The job description emphasises: ${kws.slice(0, 5).join(", ")}. Give evidence from your experience for any two.`, kws));
    }
    qs.push(...technical().slice(0, 2));
    if (/amazon/i.test(company)) qs.push(mk("Company-specific", "Describe a time you showed customer obsession and a time you disagreed and committed (Leadership-Principles style).", BEH_KW));
    return qs.slice(0, n + 1);
  };

  switch (o.category) {
    case "Technical": return technical();
    case "HR": return hr();
    case "Coding": return coding();
    case "Aptitude": return aptitude();
    case "Behavioral": return behavioral();
    case "Resume-based": return resumeBased();
    default: return companySpecific();
  }
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export function evaluateAnswer(q: Pick<Question, "category" | "type" | "text" | "keywords" | "answer">, answer: string) {
  const a = answer.trim();
  const lower = a.toLowerCase();
  const words = a.split(/\s+/).filter(Boolean);
  const n = words.length;
  const hits = q.keywords.filter((k) => lower.includes(k.toLowerCase()));
  const missed = q.keywords.filter((k) => !lower.includes(k.toLowerCase()));
  const ratio = q.keywords.length ? hits.length / q.keywords.length : 0.4;
  const qWords = new Set(q.text.toLowerCase().match(/[a-z]{5,}/g) ?? []);
  const overlap = [...qWords].filter((w) => lower.includes(w)).length / Math.max(1, qWords.size);
  const markers = ["first", "then", "next", "finally", "because", "therefore", "approach", "edge case", "complexity", "trade-off", "tradeoff", "example", "assum", "test", "however", "so that"].filter((m) => lower.includes(m)).length;
  const sentences = a.split(/[.!?]+/).filter((s) => s.trim().length > 3);
  const avgLen = sentences.length ? n / sentences.length : n;

  if (n < 4) {
    return { scores: { relevance: 5, technical: 5, problemSolving: 5, clarity: 5, structure: 5 }, overall: 5, missed, feedback: ["Answer is too short to evaluate. Aim for 40–150 words with an example."] };
  }

  const aptCorrect = q.type === "aptitude" && q.answer ? new RegExp(`(^|[^0-9.])${q.answer.replace(".", "\\.")}([^0-9]|$)`).test(a) : null;
  const relevance = clamp(18 + ratio * 50 + overlap * 20 + Math.min(n, 60) / 60 * 12);
  const technical = aptCorrect !== null ? (aptCorrect ? 98 : 20) : clamp(15 + ratio * 72 + (n > 50 ? 10 : 0));
  const problemSolving = clamp(22 + Math.min(markers, 6) * 11 + (q.type === "coding" && /o\(|complexity/.test(lower) ? 12 : 0));
  const clarity = clamp((n >= 40 && n <= 200 ? 78 : n >= 20 ? 55 : n > 260 ? 58 : 35) + (avgLen > 4 && avgLen <= 28 ? 12 : 0));
  const starHits = ["situation", "task", "action", "result", "learned", "outcome"].filter((m) => lower.includes(m)).length;
  const structure = clamp(q.category === "Behavioral" ? 25 + starHits * 14 + (/\bi\b/.test(lower) ? 10 : 0) + (n >= 60 ? 10 : 0) : 25 + Math.min(markers, 5) * 11 + (a.includes("\n") ? 8 : 0) + (n > 40 ? 12 : 0));
  const overall = clamp(relevance * 0.25 + technical * 0.3 + problemSolving * 0.15 + clarity * 0.15 + structure * 0.15);

  const feedback: string[] = [];
  if (aptCorrect === false) feedback.push(`The expected numeric answer was ${q.answer}. Re-check your working.`);
  if (aptCorrect === true) feedback.push("Correct answer.");
  if (technical < 60 && q.type !== "aptitude" && missed.length) feedback.push(`Consider covering: ${missed.slice(0, 4).join(", ")}.`);
  if (n < 30) feedback.push("Add more depth — explain the 'why' and give a concrete example.");
  if (n > 220) feedback.push("Tighten the answer; interviewers value concise, structured responses.");
  if (q.category === "Behavioral" && starHits < 3) feedback.push("Use the STAR structure: Situation, Task, Action, Result.");
  if (q.type === "coding" && !/o\(|complexity/.test(lower)) feedback.push("State the time and space complexity of your approach.");
  if (markers < 2 && q.type !== "aptitude") feedback.push("Structure your reasoning with connectors (first, then, because) and mention edge cases.");
  if (!feedback.length) feedback.push("Good answer — relevant, structured and reasonably complete.");
  return { scores: { relevance, technical, problemSolving, clarity, structure }, overall, missed, feedback };
}
