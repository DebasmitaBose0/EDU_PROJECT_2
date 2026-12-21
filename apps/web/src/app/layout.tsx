import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PulseStack — Multi-Tenant SaaS Dashboard",
  description: "Production-grade multi-tenant SaaS dashboard with RBAC, metered quotas, and subscription billing.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
