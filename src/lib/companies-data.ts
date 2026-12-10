import type { CompanyProfile, CompanyRole } from "@/db/schema";
import { ROLE_TEMPLATES, roleTemplate } from "./roles";

export type CompanySeed = {
  name: string;
  cat: "Technology" | "Indian IT & Consulting";
  industry: string;
  careers: string;
  overview: string;
  type: "bigtech" | "product" | "hardware" | "services";
  roles: string[];
  focus?: string[];
  domains: string[];
  process?: string[];
  topics?: string[];
  prog?: string[];
};

export const slugify = (n: string) =>
  n.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const TYPE_DEFAULTS: Record<CompanySeed["type"], Pick<CompanyProfile, "process" | "assessment" | "eligibility" | "hiringNotes" | "topics" | "programming">> = {
  bigtech: {
    process: ["Online application or referral", "Online coding assessment", "Technical interviews (DSA + problem solving)", "Design / domain discussion (role dependent)", "Behavioral / hiring-manager round"],
    assessment: ["Timed coding problems (medium–hard)", "Role-specific technical screens", "Structured behavioral evaluation"],
    eligibility: ["Bachelor's/Master's in CS or a related field (varies by role)", "Strong CS fundamentals and problem solving", "Graduation-year and academic criteria are set per posting — confirm on the official page"],
    topics: ["Arrays, strings, hashing, two pointers", "Trees, graphs, recursion, dynamic programming", "Time/space complexity analysis", "OOP and core CS (OS, DBMS, networks)", "Project deep-dives and trade-offs", "Behavioral stories (STAR format)"],
    programming: ["Python", "Java", "C++"],
    hiringNotes: "Large technology employers typically run multi-round, problem-solving-heavy processes. Details change often — always rely on the official posting.",
  },
  product: {
    process: ["Application / campus or off-campus drive", "Written or online technical test", "Technical interview rounds", "Managerial / HR discussion"],
    assessment: ["Programming and logic questions", "Domain / fundamentals test", "Project discussion"],
    eligibility: ["Degree in engineering or related discipline (varies)", "Solid programming fundamentals", "Academic cut-offs vary per drive — confirm with the official posting"],
    topics: ["Programming fundamentals and logic building", "Data structures with practical coding", "DBMS and SQL", "Projects and past work", "Product thinking and communication"],
    programming: ["Java", "Python", "JavaScript"],
    hiringNotes: "Product companies often emphasise practical programming and depth in projects. Process details vary by year and role.",
  },
  hardware: {
    process: ["Online application", "Technical screening (role specific)", "Technical interviews", "Hiring-manager / HR round"],
    assessment: ["Domain fundamentals (digital design, systems, networks or software)", "Programming / scripting assessment"],
    eligibility: ["B.E/B.Tech or M.E/M.Tech in CSE/ECE/EEE or related", "Strong fundamentals in the target domain", "Criteria vary per posting"],
    topics: ["C/C++ and systems programming", "Computer architecture and OS", "Networking or embedded fundamentals", "Python scripting and automation", "Project deep-dive"],
    programming: ["C", "C++", "Python"],
    hiringNotes: "Hardware/systems employers weigh fundamentals in architecture, OS, networks and low-level programming.",
  },
  services: {
    process: ["Registration / campus or national qualifier drive", "Online aptitude, reasoning and verbal test", "Coding / technical assessment", "Technical interview", "HR interview"],
    assessment: ["Quantitative aptitude + logical reasoning", "Verbal ability", "Basic-to-medium coding questions", "Communication evaluation"],
    eligibility: ["B.E/B.Tech/MCA/M.Sc as specified in the drive notice", "Minimum aggregate percentage/CGPA as per notice (commonly 60%+ — verify)", "Limits on standing arrears vary — verify in the official notice"],
    topics: ["Quantitative aptitude and logical reasoning", "Verbal ability and email/communication skills", "Programming basics (C/Java/Python), OOP", "DBMS/SQL and basic networking", "Project explanation and HR questions"],
    programming: ["Java", "Python", "C"],
    hiringNotes: "IT-services firms usually hire in volume through aptitude + coding tests followed by technical and HR rounds. Check the specific drive notice for current criteria.",
  },
};

export function buildRoles(roleNames: string[], focus: string[] = []): CompanyRole[] {
  return roleNames.map((rn) => {
    const t = roleTemplate(rn);
    const skills = t.skills.map((x) => ({ ...x, w: focus.includes(x.name) ? Math.min(3, x.w + 1) : x.w }));
    for (const f of focus) if (!skills.some((x) => x.name === f)) skills.push({ name: f, w: 2 });
    return { name: t.name, skills, keywords: t.keywords };
  });
}

export function buildProfile(c: Pick<CompanySeed, "type" | "roles" | "focus" | "process" | "topics" | "prog"> & { cat: string }): CompanyProfile {
  const d = TYPE_DEFAULTS[c.type];
  return {
    category: c.cat,
    type: c.type,
    roles: buildRoles(c.roles, c.focus),
    fresher: c.type === "services" ? "Regular large-scale fresher hiring (graduate/trainee programs) is commonly reported — check the current drive." : "Fresher / new-graduate and early-career roles are published on the official careers page when open.",
    internships: "Internship programs are typically listed on the official careers page; availability and timing vary by year.",
    eligibility: d.eligibility,
    qualifications: ["Strong programming fundamentals", "Relevant projects or internships", "Clear communication", "Certifications are helpful but rarely mandatory"],
    process: c.process ?? d.process,
    assessment: d.assessment,
    topics: [...(c.topics ?? []), ...d.topics].slice(0, 9),
    programming: c.prog ?? d.programming,
    hiringNotes: d.hiringNotes,
  };
}

const SW = ["Software Engineer", "Data Scientist", "AI/ML Engineer", "Cloud Engineer", "Cybersecurity Analyst"];
const SVC = ["Software Developer", "Business Analyst", "Data Analyst", "Cloud Engineer", "Cybersecurity Analyst", "DevOps Engineer", "Full Stack Developer"];

export const COMPANY_SEEDS: CompanySeed[] = [
  { name: "Google", cat: "Technology", type: "bigtech", industry: "Internet, Cloud & AI", careers: "https://www.google.com/about/careers/applications/", overview: "Global technology company known for Search, Android, Chrome, YouTube, Google Cloud and AI research.", roles: ["Software Engineer", "Data Scientist", "AI/ML Engineer", "Cloud Engineer", "UI/UX Designer"], focus: ["System Design", "Python"], domains: ["Search", "Cloud", "AI/ML", "Android", "Ads"], topics: ["Graph and DP problem solving under time pressure", "Clear communication while coding", "Googleyness-style behavioral questions"] },
  { name: "Microsoft", cat: "Technology", type: "bigtech", industry: "Software, Cloud & AI", careers: "https://careers.microsoft.com/", overview: "Software and cloud leader behind Windows, Office, Azure, GitHub and AI services.", roles: ["Software Engineer", "Data Scientist", "Cloud Engineer", "Cybersecurity Analyst", "Business Analyst"], focus: ["Azure", "C#"], domains: ["Azure", "Office 365", "GitHub", "AI/Copilot", "Security"], topics: ["Linked lists, trees and design of simple classes", "Azure and cloud fundamentals", "Growth-mindset behavioral questions"] },
  { name: "Amazon", cat: "Technology", type: "bigtech", industry: "E-commerce, Cloud & Logistics", careers: "https://www.amazon.jobs/", overview: "E-commerce and cloud computing company (AWS) with large logistics, devices and ML operations.", roles: ["Software Engineer", "Data Analyst", "Business Analyst", "Cloud Engineer", "Data Scientist"], focus: ["AWS", "SQL"], domains: ["AWS", "E-commerce", "Logistics", "Alexa/Devices", "ML"], topics: ["Leadership Principles behavioral stories (STAR)", "SQL joins, window functions and business case questions", "Ownership and customer-obsession examples"] },
  { name: "Apple", cat: "Technology", type: "bigtech", industry: "Consumer Hardware & Software", careers: "https://www.apple.com/careers/us/", overview: "Designs consumer devices, operating systems and services such as iPhone, Mac, iOS and iCloud.", roles: ["Software Engineer", "AI/ML Engineer", "UI/UX Designer", "Cybersecurity Analyst"], focus: ["Swift", "C++"], domains: ["iOS", "macOS", "Silicon", "Services", "Privacy"], topics: ["Swift/Objective-C or C/C++ depth", "Design for performance and privacy", "Team-specific domain discussions"] },
  { name: "NVIDIA", cat: "Technology", type: "hardware", industry: "GPUs, AI Computing", careers: "https://www.nvidia.com/en-us/about-nvidia/careers/", overview: "Accelerated computing company building GPUs, CUDA software and AI platforms.", roles: ["Software Engineer", "AI/ML Engineer", "Data Scientist"], focus: ["C++", "Deep Learning"], domains: ["GPU", "CUDA", "Deep Learning", "Autonomous Vehicles", "Graphics"], topics: ["C/C++ and memory model", "Parallel computing concepts", "Deep learning fundamentals"], prog: ["C++", "Python", "C"] },
  { name: "Meta", cat: "Technology", type: "bigtech", industry: "Social Platforms & AI", careers: "https://www.metacareers.com/", overview: "Operates Facebook, Instagram, WhatsApp and develops AI and AR/VR technologies.", roles: ["Software Engineer", "Data Scientist", "AI/ML Engineer", "UI/UX Designer"], focus: ["System Design", "Python"], domains: ["Social", "AI", "AR/VR", "Messaging", "Infrastructure"], topics: ["Fast, accurate coding with edge cases", "Product sense and metrics", "Impact-focused behavioral stories"] },
  { name: "Adobe", cat: "Technology", type: "product", industry: "Creative & Document Software", careers: "https://careers.adobe.com/", overview: "Software company behind Photoshop, Acrobat, Creative Cloud and Experience Cloud.", roles: ["Software Engineer", "Data Scientist", "UI/UX Designer", "Full Stack Developer"], focus: ["DSA", "JavaScript"], domains: ["Creative Cloud", "Document Cloud", "Experience Cloud", "GenAI (Firefly)"], prog: ["C++", "Java", "JavaScript"] },
  { name: "Oracle", cat: "Technology", type: "product", industry: "Databases & Enterprise Cloud", careers: "https://www.oracle.com/careers/", overview: "Enterprise software and cloud company known for the Oracle Database, Java and OCI.", roles: ["Software Engineer", "Cloud Engineer", "Software Developer", "Data Analyst"], focus: ["SQL", "Java"], domains: ["Database", "OCI", "Java", "Enterprise Apps"], topics: ["Advanced SQL and indexing", "Java collections and concurrency"] },
  { name: "IBM", cat: "Technology", type: "product", industry: "Enterprise IT, Hybrid Cloud & AI", careers: "https://www.ibm.com/careers", overview: "Enterprise technology and consulting company focused on hybrid cloud, AI and quantum.", roles: ["Software Developer", "Data Scientist", "Cloud Engineer", "Cybersecurity Analyst", "Business Analyst"], focus: ["Cloud"].filter(() => false), domains: ["Hybrid Cloud", "Watson AI", "Consulting", "Quantum"] },
  { name: "Intel", cat: "Technology", type: "hardware", industry: "Semiconductors & Systems", careers: "https://jobs.intel.com/", overview: "Semiconductor company designing CPUs, GPUs and systems software.", roles: ["Software Engineer", "AI/ML Engineer", "Cybersecurity Analyst"], focus: ["C++", "Linux"], domains: ["CPU", "FPGA", "AI Accelerators", "Foundry"], prog: ["C", "C++", "Python"] },
  { name: "Cisco", cat: "Technology", type: "hardware", industry: "Networking & Security", careers: "https://jobs.cisco.com/", overview: "Networking, security and collaboration technology provider.", roles: ["Software Engineer", "Cybersecurity Analyst", "Cloud Engineer", "DevOps Engineer"], focus: ["Computer Networks", "Python"], domains: ["Networking", "Security", "Collaboration (Webex)", "Observability"], topics: ["TCP/IP, routing and switching basics", "Python automation"] },
  { name: "Salesforce", cat: "Technology", type: "product", industry: "CRM & Cloud Software", careers: "https://careers.salesforce.com/", overview: "Cloud CRM provider with Sales, Service, Marketing, Slack and Data Cloud products.", roles: ["Software Engineer", "Full Stack Developer", "Business Analyst", "Data Analyst"], focus: ["Java", "SQL"], domains: ["CRM", "Slack", "Data Cloud", "AI (Einstein)"] },
  { name: "Zoho", cat: "Technology", type: "product", industry: "Business SaaS (Chennai, India)", careers: "https://www.zoho.com/careers/", overview: "India-headquartered SaaS company with a broad suite of business, developer and productivity applications.", roles: ["Software Developer", "Software Engineer", "Full Stack Developer", "UI/UX Designer"], focus: ["C", "Problem Solving"], domains: ["SaaS", "CRM", "Analytics", "Collaboration"], process: ["Application / campus or off-campus drive", "Written round on programming logic (historically reported)", "Advanced programming / problem-solving rounds", "Technical interview with project discussion", "HR interview"], topics: ["Logic-building programs without libraries", "Pattern, string and array programs", "Design small systems (e.g., parking lot, bank) using OOP"], prog: ["C", "Java", "Python"] },
  { name: "Freshworks", cat: "Technology", type: "product", industry: "SaaS – CX & ITSM (Chennai, India)", careers: "https://www.freshworks.com/company/careers/", overview: "Customer-engagement and IT service management SaaS company with major engineering teams in India.", roles: ["Software Engineer", "Full Stack Developer", "Data Analyst", "UI/UX Designer"], focus: ["JavaScript", "REST APIs"], domains: ["CRM", "Helpdesk", "ITSM", "AI (Freddy)"] },
  { name: "Dell", cat: "Technology", type: "hardware", industry: "Computers, Infrastructure & Services", careers: "https://jobs.dell.com/", overview: "Provider of PCs, servers, storage and IT solutions.", roles: ["Software Engineer", "Cloud Engineer", "Business Analyst", "Cybersecurity Analyst"], focus: ["Linux"], domains: ["Infrastructure", "Storage", "PCs", "Cloud"] },
  { name: "HP", cat: "Technology", type: "hardware", industry: "Personal Systems & Printing", careers: "https://jobs.hp.com/", overview: "Personal computing and printing company with growing software and services teams.", roles: ["Software Engineer", "Data Analyst", "Cybersecurity Analyst"], focus: ["Python"], domains: ["PCs", "Printing", "Services", "Security"] },
  { name: "TCS", cat: "Indian IT & Consulting", type: "services", industry: "IT Services & Consulting", careers: "https://www.tcs.com/careers", overview: "Large Indian multinational IT services, consulting and business solutions organisation.", roles: SVC, focus: ["SQL"], domains: ["IT Services", "Consulting", "Digital", "Cloud"], process: ["Registration (e.g., via the national qualifier test, when announced)", "Aptitude, reasoning and verbal assessment", "Coding assessment (for advanced profiles)", "Technical interview", "Managerial and HR interview"] },
  { name: "Infosys", cat: "Indian IT & Consulting", type: "services", industry: "IT Services & Consulting", careers: "https://www.infosys.com/careers/", overview: "Indian multinational IT services and digital consulting company.", roles: SVC, focus: ["Python"], domains: ["IT Services", "Digital", "Consulting", "Cloud"] },
  { name: "Wipro", cat: "Indian IT & Consulting", type: "services", industry: "IT Services & Consulting", careers: "https://careers.wipro.com/", overview: "Indian IT, consulting and business process services company.", roles: SVC, focus: ["Java"], domains: ["IT Services", "Consulting", "Engineering", "Cloud"] },
  { name: "Accenture", cat: "Indian IT & Consulting", type: "services", industry: "Consulting & Professional Services", careers: "https://www.accenture.com/in-en/careers", overview: "Global professional services company in strategy, consulting, technology and operations.", roles: SVC, focus: ["Cloud"].filter(() => false), domains: ["Consulting", "Technology", "Operations", "Cloud"], process: ["Online application / campus drive", "Cognitive and technical assessment", "Coding assessment", "Communication assessment", "Technical + HR interview"] },
  { name: "Cognizant", cat: "Indian IT & Consulting", type: "services", industry: "IT Services & Consulting", careers: "https://careers.cognizant.com/", overview: "Global IT services company with strong digital engineering and consulting practices.", roles: SVC, focus: ["SQL", "Java"], domains: ["IT Services", "Digital Engineering", "Healthcare IT"] },
  { name: "Capgemini", cat: "Indian IT & Consulting", type: "services", industry: "Consulting & Technology Services", careers: "https://www.capgemini.com/careers/", overview: "European multinational consulting, technology and engineering services company.", roles: SVC, focus: ["Cloud"].filter(() => false), domains: ["Consulting", "Engineering Services", "Cloud", "Data"] },
  { name: "HCLTech", cat: "Indian IT & Consulting", type: "services", industry: "IT & Engineering Services", careers: "https://www.hcltech.com/careers", overview: "Indian multinational IT, engineering and R&D services company.", roles: SVC, focus: ["Cybersecurity"].filter(() => false), domains: ["IT Services", "Engineering R&D", "Cloud", "Cybersecurity"] },
  { name: "LTIMindtree", cat: "Indian IT & Consulting", type: "services", industry: "IT Services & Digital Solutions", careers: "https://www.ltimindtree.com/careers/", overview: "Indian technology consulting and digital solutions company formed from the merger of L&T Infotech and Mindtree.", roles: SVC, focus: ["Cloud"].filter(() => false), domains: ["Digital", "Cloud", "Data", "Enterprise"] },
  { name: "Tech Mahindra", cat: "Indian IT & Consulting", type: "services", industry: "Telecom & IT Services", careers: "https://careers.techmahindra.com/", overview: "Indian IT services company with strength in telecom, networks and digital transformation.", roles: SVC, focus: ["Computer Networks"], domains: ["Telecom", "IT Services", "5G", "Digital"] },
  { name: "Hexaware", cat: "Indian IT & Consulting", type: "services", industry: "IT Services & Automation", careers: "https://hexaware.com/careers/", overview: "IT services and consulting company focusing on automation, cloud and digital transformation.", roles: SVC, focus: ["Cloud"].filter(() => false), domains: ["Automation", "Cloud", "Digital", "BPO"] },
  { name: "Persistent Systems", cat: "Indian IT & Consulting", type: "services", industry: "Digital Engineering & Product Services", careers: "https://www.persistent.com/careers/", overview: "Indian digital engineering and software product services company.", roles: ["Software Engineer", "Full Stack Developer", "Data Analyst", "Cloud Engineer", "DevOps Engineer"], focus: ["DSA"], domains: ["Product Engineering", "Cloud", "Data", "AI"], process: ["Online application / campus drive", "Online aptitude + coding test", "Technical interviews", "HR / managerial round"] },
];

export { ROLE_TEMPLATES };
