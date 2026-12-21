import { notFound } from "next/navigation";
import { DashboardClient } from "@/components/DashboardClient";
import { getServerDashboard } from "@/lib/server-api";

export default async function WorkspaceOverviewPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const data = await getServerDashboard(workspaceSlug);

  if (!data) {
    notFound();
  }

  return <DashboardClient initialData={data} />;
}
