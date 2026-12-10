import { redirect } from "next/navigation";
import { requirePage } from "@/lib/auth";
import StudentDashboard from "./student";

export default async function Page() {
  const u = await requirePage();
  if (u.role === "OFFICER") redirect("/officer");
  if (u.role === "ADMIN") redirect("/admin");
  return <StudentDashboard />;
}
