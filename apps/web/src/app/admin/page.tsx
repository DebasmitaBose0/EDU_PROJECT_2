import { redirect } from "next/navigation";
import { AdminClient } from "@/components/AdminClient";
import { getServerAdminOverview, getServerSession } from "@/lib/server-api";

export default async function AdminPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  if (!session.user.isSuperAdmin) {
    const fallback = session.workspaces[0]?.slug;
    redirect(fallback ? `/${fallback}` : "/login");
  }

  const data = await getServerAdminOverview();
  if (!data) {
    redirect(session.workspaces[0]?.slug ? `/${session.workspaces[0].slug}` : "/login");
  }

  return (
    <AdminClient
      data={data}
      backHref={session.workspaces[0]?.slug ? `/${session.workspaces[0].slug}` : "/"}
    />
  );
}
