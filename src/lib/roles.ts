export type RoleTemplate = {
  name: string;
  description: string;
  skills: { name: string; w: number }[];
  keywords: string[];
  projects: string[];
  certs: string[];
  degrees: string[];
};

const s = (str: string) =>
  str.split(",").map((x) => {
    const [name, w] = x.trim().split(":");
    return { name, w: Number(w ?? 2) };
  });

export const ROLE_TEMPLATES: RoleTemplate[] = [
  {
    name: "Software Engineer",
    description: "Designs, builds and maintains software systems and services.",
    skills: s("DSA:3,Problem Solving:3,Java:2,Python:2,C++:2,OOP:3,DBMS:2,Operating Systems:2,Computer Networks:1,SQL:2,Git:2,System Design:2,Software Testing:1,Communication:2"),
    keywords: ["algorithms", "scalable", "debugging", "unit testing", "api", "design", "performance", "code review", "agile", "latency"],
    projects: ["Build a URL shortener with REST API, database and caching", "Implement a mini key-value store with persistence", "Create a collaborative to-do app with auth and tests", "Solve and document 150+ DSA problems with complexity notes"],
    certs: ["Meta Back-End Developer (Coursera)", "Oracle Certified Associate Java", "AWS Cloud Practitioner"],
    degrees: ["B.E/B.Tech CSE/IT/AI&DS/ECE", "M.E/M.Tech", "MCA"],
  },
  {
    name: "Full Stack Developer",
    description: "Builds both front-end interfaces and back-end services.",
    skills: s("JavaScript:3,TypeScript:2,React:3,Node.js:3,HTML:2,CSS:2,REST APIs:3,SQL:2,MongoDB:2,Git:2,Docker:1,Next.js:2,DSA:1,Communication:2"),
    keywords: ["responsive", "state management", "api integration", "authentication", "deployment", "component", "full stack", "testing"],
    projects: ["E-commerce app with auth, cart and payments (test mode)", "Real-time chat with WebSockets", "Job board with role-based access and search", "Deploy a CI/CD pipeline for a MERN/Next.js app"],
    certs: ["Meta Front-End/Full-Stack (Coursera)", "freeCodeCamp Full Stack", "MongoDB Developer Associate"],
    degrees: ["B.E/B.Tech CSE/IT", "MCA", "B.Sc CS"],
  },
  {
    name: "Web Developer",
    description: "Creates responsive, accessible websites and web applications.",
    skills: s("HTML:3,CSS:3,JavaScript:3,React:2,Tailwind CSS:1,REST APIs:2,Git:2,Figma:1,Node.js:1,Communication:1"),
    keywords: ["responsive", "accessibility", "cross-browser", "performance", "seo", "ui", "component"],
    projects: ["Personal portfolio with Lighthouse score 90+", "Weather dashboard consuming a public API", "Clone of a landing page with animations", "Accessible form-heavy web app"],
    certs: ["freeCodeCamp Responsive Web Design", "Meta Front-End Developer"],
    degrees: ["B.E/B.Tech any stream", "B.Sc CS", "Diploma + degree"],
  },
  {
    name: "Data Analyst",
    description: "Turns data into insights through SQL, spreadsheets, visualization and storytelling.",
    skills: s("SQL:3,Excel:3,Python:2,Statistics:3,Data Visualization:3,Power BI:2,Tableau:2,Pandas:2,Data Analysis:3,Communication:2,Problem Solving:2"),
    keywords: ["dashboard", "kpi", "insights", "stakeholders", "reporting", "business metrics", "data cleaning", "a/b testing"],
    projects: ["Sales performance dashboard in Power BI/Tableau", "SQL case study: customer churn analysis", "EDA on a public Kaggle dataset with written insights", "A/B test analysis with statistical significance"],
    certs: ["Google Data Analytics Certificate", "Microsoft PL-300 Power BI", "Tableau Desktop Specialist"],
    degrees: ["B.E/B.Tech any stream", "B.Sc Statistics/Maths/CS", "MBA Analytics"],
  },
  {
    name: "Data Scientist",
    description: "Builds statistical and machine learning models to solve business problems.",
    skills: s("Python:3,Machine Learning:3,Statistics:3,Pandas:2,NumPy:2,Scikit-learn:3,SQL:2,Deep Learning:2,Data Visualization:2,Problem Solving:2,Communication:2"),
    keywords: ["model", "feature engineering", "evaluation", "regression", "classification", "experiment", "hypothesis", "deployment"],
    projects: ["End-to-end ML project with model evaluation and a Streamlit demo", "Time-series forecasting on real data", "NLP sentiment classifier with error analysis", "Kaggle competition with a documented write-up"],
    certs: ["IBM Data Science Professional", "DeepLearning.AI Machine Learning Specialization", "Azure DP-100"],
    degrees: ["B.E/B.Tech CSE/AI&DS/IT", "M.Sc/M.Tech Data Science"],
  },
  {
    name: "AI/ML Engineer",
    description: "Develops, optimizes and deploys machine learning and AI systems.",
    skills: s("Python:3,Machine Learning:3,Deep Learning:3,PyTorch:2,TensorFlow:2,NLP:2,Generative AI:2,LLMs:2,Docker:1,MLOps:1,DSA:2,Git:2,Statistics:2"),
    keywords: ["neural networks", "inference", "fine-tuning", "transformers", "pipeline", "deployment", "gpu", "evaluation"],
    projects: ["RAG chatbot over college documents with evaluation", "Image classifier deployed as an API with Docker", "Fine-tune a small transformer for text classification", "MLOps pipeline with experiment tracking"],
    certs: ["DeepLearning.AI Deep Learning Specialization", "TensorFlow Developer Certificate", "AWS ML Specialty (advanced)"],
    degrees: ["B.E/B.Tech CSE/AI&DS", "M.Tech AI/ML"],
  },
  {
    name: "Cloud Engineer",
    description: "Designs and operates scalable, secure cloud infrastructure.",
    skills: s("AWS:3,Azure:2,Linux:3,Computer Networks:2,Docker:2,Kubernetes:2,Terraform:2,Python:2,Bash:2,CI/CD:2,Git:2,Cybersecurity:1"),
    keywords: ["infrastructure as code", "high availability", "iam", "vpc", "monitoring", "cost optimization", "serverless"],
    projects: ["Deploy a 3-tier app on AWS with VPC, EC2, RDS", "Terraform module for a static site with CDN", "Containerize and deploy to Kubernetes (kind/minikube)", "Serverless API with Lambda + DynamoDB"],
    certs: ["AWS Cloud Practitioner → Solutions Architect Associate", "Azure AZ-900/AZ-104", "Google Associate Cloud Engineer"],
    degrees: ["B.E/B.Tech CSE/IT/ECE", "MCA"],
  },
  {
    name: "DevOps Engineer",
    description: "Automates build, test, deployment and monitoring pipelines.",
    skills: s("Linux:3,Git:3,CI/CD:3,Docker:3,Kubernetes:2,Jenkins:2,Terraform:2,AWS:2,Bash:2,Python:2,Computer Networks:1"),
    keywords: ["pipeline", "automation", "observability", "infrastructure as code", "release", "monitoring", "containers"],
    projects: ["CI/CD pipeline with GitHub Actions to Docker registry and cloud", "Monitoring stack with Prometheus + Grafana", "Infrastructure as code for a staging environment", "Blue/green deployment demo"],
    certs: ["Certified Kubernetes Administrator (CKA)", "AWS DevOps Engineer", "HashiCorp Terraform Associate"],
    degrees: ["B.E/B.Tech CSE/IT/ECE", "MCA"],
  },
  {
    name: "Cybersecurity Analyst",
    description: "Protects systems and data through monitoring, testing and incident response.",
    skills: s("Cybersecurity:3,Network Security:3,Computer Networks:3,Linux:2,Ethical Hacking:2,Cryptography:2,SIEM:2,Penetration Testing:2,Python:1,Operating Systems:2,Communication:1"),
    keywords: ["vulnerability", "incident response", "threat", "owasp", "siem", "risk", "encryption", "compliance"],
    projects: ["Home lab with SIEM log analysis", "OWASP Top 10 web app vulnerability assessment report", "Network traffic analysis with Wireshark", "Capture-the-flag write-ups on TryHackMe/HackTheBox"],
    certs: ["CompTIA Security+", "CEH (Certified Ethical Hacker)", "Google Cybersecurity Certificate"],
    degrees: ["B.E/B.Tech CSE/IT/ECE", "M.Sc Cyber Security"],
  },
  {
    name: "Business Analyst",
    description: "Bridges business needs and technical solutions through analysis and documentation.",
    skills: s("Business Analysis:3,Requirements Gathering:3,SQL:2,Excel:3,JIRA:2,Communication:3,Presentation:2,Data Visualization:2,Power BI:1,Agile:2,Problem Solving:2"),
    keywords: ["stakeholders", "requirements", "user stories", "process mapping", "kpi", "gap analysis", "documentation"],
    projects: ["BRD + user stories for a campus app", "Process improvement case study with flow diagrams", "KPI dashboard with recommendations", "Competitive analysis report"],
    certs: ["ECBA (IIBA)", "Google Project Management", "Microsoft PL-300"],
    degrees: ["B.E/B.Tech any", "BBA/MBA", "B.Com"],
  },
  {
    name: "UI/UX Designer",
    description: "Designs intuitive, accessible and visually appealing digital experiences.",
    skills: s("UI/UX Design:3,Figma:3,Wireframing:3,Prototyping:2,User Research:2,HTML:1,CSS:1,Communication:2,Presentation:2"),
    keywords: ["user flow", "usability", "design system", "accessibility", "persona", "prototype", "heuristic"],
    projects: ["End-to-end case study redesigning a campus portal", "Design system in Figma with components", "Mobile app prototype with usability testing", "Accessibility audit of an existing website"],
    certs: ["Google UX Design Certificate", "Interaction Design Foundation courses", "Figma Config learning paths"],
    degrees: ["B.E/B.Tech any", "B.Des", "B.Sc Multimedia"],
  },
  {
    name: "Software Developer",
    description: "General software development role across product and services companies.",
    skills: s("Java:3,Python:2,OOP:3,DSA:2,SQL:2,DBMS:2,Git:2,REST APIs:2,Problem Solving:2,Software Testing:1,Communication:2"),
    keywords: ["development", "coding", "debugging", "testing", "sdlc", "api", "database"],
    projects: ["Library management system with REST API", "Inventory app with database and unit tests", "Open-source contribution with merged PR"],
    certs: ["Oracle Java SE", "Microsoft Azure Fundamentals"],
    degrees: ["B.E/B.Tech any stream", "MCA", "B.Sc CS"],
  },
];

export const ROLE_NAMES = ROLE_TEMPLATES.map((r) => r.name);

export function roleTemplate(name?: string | null): RoleTemplate {
  const n = (name ?? "").toLowerCase();
  return (
    ROLE_TEMPLATES.find((r) => r.name.toLowerCase() === n) ??
    ROLE_TEMPLATES.find((r) => n.includes(r.name.toLowerCase().split(" ")[0]) && n.length > 3) ??
    ROLE_TEMPLATES[0]
  );
}

export const RESOURCES: Record<string, { title: string; url: string }> = {
  Language: { title: "CS50 / freeCodeCamp programming courses", url: "https://www.freecodecamp.org/learn" },
  Web: { title: "The Odin Project / MDN Web Docs", url: "https://developer.mozilla.org/en-US/docs/Learn" },
  Data: { title: "Kaggle Learn (SQL, Pandas, Visualization)", url: "https://www.kaggle.com/learn" },
  "AI/ML": { title: "DeepLearning.AI / fast.ai courses", url: "https://www.deeplearning.ai/courses/" },
  "Cloud & DevOps": { title: "Roadmap.sh DevOps + provider free tiers", url: "https://roadmap.sh/devops" },
  "CS Fundamentals": { title: "NeetCode roadmap / GeeksforGeeks CS subjects", url: "https://neetcode.io/roadmap" },
  Security: { title: "TryHackMe learning paths", url: "https://tryhackme.com/" },
  Design: { title: "Google UX Design resources / Figma Learn", url: "https://help.figma.com/hc/en-us/categories/360002051613" },
  Business: { title: "Coursera / IIBA business analysis primer", url: "https://www.coursera.org/browse/business" },
};
