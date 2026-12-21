import { cookies } from "next/headers";
import type {
  AdminOverviewDTO,
  AnalyticsDTO,
  AuthMeDTO,
  BillingStateDTO,
  DashboardDTO,
  InvitationDTO,
  InvoiceDTO,
  MemberDTO,
  Plan,
  PlanLimits,
} from "@saas/shared";

const API_INTERNAL_URL =
  process.env.API_INTERNAL_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:4000/api";

async function serverFetch<T>(path: string): Promise<T | null> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  try {
    const res = await fetch(`${API_INTERNAL_URL}${path}`, {
      headers: { Cookie: cookieHeader },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<AuthMeDTO | null> {
  return serverFetch<AuthMeDTO>("/auth/me");
}

export async function getServerDashboard(
  workspaceSlug: string
): Promise<DashboardDTO | null> {
  return serverFetch<DashboardDTO>(`/workspaces/${workspaceSlug}/dashboard`);
}

export async function getServerMembers(
  workspaceSlug: string
): Promise<{ members: MemberDTO[] } | null> {
  return serverFetch<{ members: MemberDTO[] }>(
    `/workspaces/${workspaceSlug}/members`
  );
}

export async function getServerBilling(workspaceSlug: string): Promise<{
  billing: BillingStateDTO;
  plans: Record<Plan, PlanLimits>;
} | null> {
  return serverFetch(`/workspaces/${workspaceSlug}/billing`);
}

export async function getServerInvoices(
  workspaceSlug: string
): Promise<{ invoices: InvoiceDTO[] } | null> {
  return serverFetch(`/workspaces/${workspaceSlug}/invoices`);
}

export async function getServerInvitations(
  workspaceSlug: string
): Promise<{ invitations: InvitationDTO[] } | null> {
  return serverFetch(`/workspaces/${workspaceSlug}/invitations`);
}

export async function getServerAnalytics(
  workspaceSlug: string
): Promise<AnalyticsDTO | null> {
  return serverFetch(`/workspaces/${workspaceSlug}/analytics`);
}

export async function getServerAdminOverview(): Promise<AdminOverviewDTO | null> {
  return serverFetch(`/admin/overview`);
}
