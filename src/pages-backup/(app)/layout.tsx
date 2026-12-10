import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { requirePage } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requirePage();
  return <AppShell user={user}>{children}</AppShell>;
}
