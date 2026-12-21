import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/server-api";

export default async function HomePage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }
  const firstSlug = session.workspaces[0]?.slug;
  if (firstSlug) {
    redirect(`/${firstSlug}`);
  }
  redirect("/login");
}
