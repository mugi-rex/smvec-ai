import { requirePage, STAFF } from "@/lib/auth";
import AdvisorClient from "./client";

export default async function Page() {
  await requirePage(STAFF);
  return <AdvisorClient />;
}
