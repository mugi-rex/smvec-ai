export type SkillDef = { name: string; cat: string; aliases: string[] };

const RAW: Record<string, string> = {
  Language:
    "C|c programming|c language;C++|cpp;Java;Python;JavaScript|js|ecmascript;TypeScript|ts;Go|golang;Rust;C#|csharp;Kotlin;Swift;PHP;R|r programming;Scala;Bash|shell scripting|shell",
  Web: "HTML|html5;CSS|css3;React|react.js|reactjs;Angular|angularjs;Vue|vue.js;Node.js|nodejs|node;Express|express.js;Next.js|nextjs;Django;Flask;Spring Boot|springboot|spring;REST APIs|rest api|restful|rest;GraphQL;Tailwind CSS|tailwind;.NET|dotnet|asp.net",
  Data: "SQL;MySQL;PostgreSQL|postgres;MongoDB|mongo;Redis;Excel|ms excel|advanced excel;Power BI|powerbi;Tableau;Pandas;NumPy;Data Visualization|data visualisation|matplotlib|seaborn;Statistics|statistical analysis;ETL|data pipelines;Spark|pyspark|apache spark;Hadoop;Data Analysis|data analytics|eda",
  "AI/ML":
    "Machine Learning|ml;Deep Learning|neural networks|cnn|rnn;TensorFlow|keras;PyTorch;Scikit-learn|sklearn;NLP|natural language processing;Computer Vision|opencv|image processing;Generative AI|genai|gen ai;LLMs|large language models|llm|langchain;Prompt Engineering;MLOps",
  "Cloud & DevOps":
    "AWS|amazon web services|ec2|s3;Azure|microsoft azure;GCP|google cloud;Docker|containers;Kubernetes|k8s;CI/CD|ci cd|github actions;Linux|unix;Git|github|gitlab;Terraform;Jenkins",
  "CS Fundamentals":
    "DSA|data structures|algorithms|data structures and algorithms|data structures & algorithms;OOP|oops|object oriented|object-oriented;DBMS|database management;Operating Systems|operating system|os concepts;Computer Networks|computer networking|networking;System Design|low level design|high level design;Problem Solving|competitive programming|leetcode|hackerrank|codechef;Design Patterns;Software Testing|manual testing|test automation|selenium|qa;Agile|scrum",
  Security:
    "Cybersecurity|cyber security|information security;Network Security|firewalls;Ethical Hacking|kali linux;Cryptography;SIEM|splunk;Penetration Testing|pentesting|vapt",
  Design: "Figma;UI/UX Design|ui ux|ux design|ui design;Wireframing;User Research;Prototyping;Adobe XD",
  Business:
    "Business Analysis|business analyst;Requirements Gathering|requirement analysis|brd;JIRA;Communication|communication skills|public speaking;Leadership;Teamwork|team player|collaboration;Presentation|presentation skills",
};

export const SKILLS: SkillDef[] = Object.entries(RAW).flatMap(([cat, row]) =>
  row.split(";").map((s) => {
    const [name, ...aliases] = s.split("|");
    return { name, cat, aliases };
  }),
);

export const SKILL_CAT: Record<string, string> = Object.fromEntries(SKILLS.map((s) => [s.name, s.cat]));

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const MATCHERS = SKILLS.map((s) => {
  const terms = [s.name, ...s.aliases].map((t) => esc(t.toLowerCase()));
  return {
    name: s.name,
    re: new RegExp(`(?<![a-z0-9+#.])(?:${terms.join("|")})(?![a-z0-9+#])`, "gi"),
  };
});

/** Count how many times each canonical skill is mentioned in the text. */
export function skillMentions(text: string): Record<string, number> {
  const out: Record<string, number> = {};
  const t = text.replace(/[\u2022\u25CF\u25AA]/g, " ");
  for (const m of MATCHERS) {
    m.re.lastIndex = 0;
    const found = t.match(m.re);
    if (found?.length) out[m.name] = found.length;
  }
  // Standalone "C" in a skills list (e.g. "C, C++, Java") – conservative.
  if (!out["C"] && /(?:^|[\s,:|•(])C(?=\s*(?:,|\/|\||;|\)|$))/m.test(text) && /c\+\+|java|python/i.test(text)) out["C"] = 1;
  return out;
}

export function extractSkills(text: string): string[] {
  return Object.keys(skillMentions(text));
}

export const LEVEL_NAMES = ["None", "Beginner", "Intermediate", "Advanced"];

export const EMERGING: Record<string, string[]> = {
  default: ["Generative AI", "LLMs", "Docker", "Git", "CI/CD"],
  "Data Analyst": ["Generative AI", "Power BI", "Python", "Data Visualization"],
  "Data Scientist": ["LLMs", "MLOps", "Generative AI", "Spark"],
  "AI/ML Engineer": ["LLMs", "Generative AI", "MLOps", "Prompt Engineering"],
  "Cloud Engineer": ["Kubernetes", "Terraform", "CI/CD"],
  "DevOps Engineer": ["Kubernetes", "Terraform", "CI/CD"],
  "Cybersecurity Analyst": ["SIEM", "Penetration Testing", "Cloud"],
  "Software Engineer": ["Generative AI", "System Design", "Docker"],
  "Full Stack Developer": ["Next.js", "TypeScript", "Generative AI"],
};
