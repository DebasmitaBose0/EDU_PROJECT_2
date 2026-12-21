import { notFound, redirect } from "next/navigation";
import { MembersClient } from "@/components/MembersClient";
import {
  getServerInvitations,
  getServerMembers,
  getServerSession,
} from "@/lib/server-api";

export default async function MembersPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const [session, data, invData] = await Promise.all([
    getServerSession(),
    getServerMembers(workspaceSlug),
    getServerInvitations(workspaceSlug),
  ]);

  if (!session) {
    redirect("/login");
  }

  const workspace = session.workspaces.find((ws) => ws.slug === workspaceSlug);
  if (!workspace || !data) {
    notFound();
  }

  return (
    <MembersClient
      workspaceSlug={workspaceSlug}
      currentRole={workspace.role}
      currentUserId={session.user.id}
      initialMembers={data.members}
      initialInvitations={invData?.invitations ?? []}
    />
  );
}
