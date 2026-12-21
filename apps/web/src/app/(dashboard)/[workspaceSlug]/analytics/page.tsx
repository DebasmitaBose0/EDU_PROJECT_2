import { notFound } from "next/navigation";
import { AnalyticsClient } from "@/components/AnalyticsClient";
import { getServerAnalytics } from "@/lib/server-api";

export default async function AnalyticsPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const data = await getServerAnalytics(workspaceSlug);
  if (!data) notFound();

  return <AnalyticsClient data={data} />;
}
