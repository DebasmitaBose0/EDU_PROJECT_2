import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { getServerSession } from "@/lib/server-api";

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const session = await getServerSession();

  if (!session) {
    redirect("/login");
  }

  const activeWorkspace = session.workspaces.find(
    (ws) => ws.slug === workspaceSlug
  );

  if (!activeWorkspace) {
    const fallback = session.workspaces[0]?.slug;
    if (fallback) {
      redirect(`/${fallback}`);
    }
    redirect("/login");
  }

  return (
    <WorkspaceShell
      user={session.user}
      workspaces={session.workspaces}
      activeWorkspace={activeWorkspace}
    >
      {children}
    </WorkspaceShell>
  );
}
