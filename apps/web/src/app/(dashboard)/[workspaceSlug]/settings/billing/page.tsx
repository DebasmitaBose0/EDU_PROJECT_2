import { notFound, redirect } from "next/navigation";
import { BillingClient } from "@/components/BillingClient";
import {
  getServerBilling,
  getServerInvoices,
  getServerSession,
} from "@/lib/server-api";

export default async function BillingPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const [session, data, invData] = await Promise.all([
    getServerSession(),
    getServerBilling(workspaceSlug),
    getServerInvoices(workspaceSlug),
  ]);

  if (!session) {
    redirect("/login");
  }

  const workspace = session.workspaces.find((ws) => ws.slug === workspaceSlug);
  if (!workspace || !data) {
    notFound();
  }

  return (
    <BillingClient
      workspaceSlug={workspaceSlug}
      currentRole={workspace.role}
      initialBilling={data.billing}
      plans={data.plans}
      initialInvoices={invData?.invoices ?? []}
    />
  );
}
