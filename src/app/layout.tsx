import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "SMVEC AI — Resume and Placement AI",
  description: "Analyze. Prepare. Connect. Get Placed. AI-powered resume analysis, company intelligence and placement management for SMVEC.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
