import { requirePage, STAFF } from "@/lib/auth";
import OfficerClient from "./client";

export default async function Page() {
  await requirePage(STAFF);
  return <OfficerClient />;
}
