import { requirePage } from "@/lib/auth";
import AdminClient from "./client";

export default async function Page() {
  await requirePage(["ADMIN"]);
  return <AdminClient />;
}
