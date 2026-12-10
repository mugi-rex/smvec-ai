export const STATUSES = ["Interested", "Saved", "Applied", "Assessment", "Interview", "Selected", "Not Selected"] as const;
export type AppStatus = (typeof STATUSES)[number];
