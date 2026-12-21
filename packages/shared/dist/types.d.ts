import type { Plan, Role, SubscriptionStatus, UsageMetric } from "./constants";
export interface UserDTO {
    id: string;
    name: string;
    email: string;
    isSuperAdmin: boolean;
    createdAt: string;
}
export interface WorkspaceSummaryDTO {
    id: string;
    name: string;
    slug: string;
    role: Role;
    plan: Plan;
    subscriptionStatus: SubscriptionStatus;
    memberCount: number;
    projectCount: number;
    createdAt: string;
}
export interface UsageMeterDTO {
    metric: UsageMetric;
    label: string;
    used: number;
    limit: number;
    remaining: number;
    percentage: number;
    periodStart: string;
    periodEnd: string;
}
export interface ProjectDTO {
    id: string;
    name: string;
    description: string | null;
    createdById: string;
    createdByName: string;
    createdAt: string;
}
export interface MemberDTO {
    id: string;
    userId: string;
    name: string;
    email: string;
    role: Role;
    joinedAt: string;
}
export interface AuditLogDTO {
    id: string;
    action: string;
    actorName: string;
    actorEmail: string;
    targetType: string;
    targetId: string | null;
    metadata: Record<string, unknown> | null;
    createdAt: string;
}
export interface BillingStateDTO {
    workspaceId: string;
    plan: Plan;
    status: SubscriptionStatus;
    currentPeriodStart: string;
    currentPeriodEnd: string;
    gracePeriodEndsAt: string | null;
    isReadOnly: boolean;
    priceMonthlyUsd: number;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
}
export interface DashboardDTO {
    workspace: WorkspaceSummaryDTO;
    billing: BillingStateDTO;
    usage: UsageMeterDTO[];
    projects: ProjectDTO[];
    recentAuditLogs: AuditLogDTO[];
}
export interface AuthMeDTO {
    user: UserDTO;
    workspaces: WorkspaceSummaryDTO[];
}
export interface ApiErrorDTO {
    error: {
        code: string;
        message: string;
        details?: unknown;
    };
}
export interface InvitationDTO {
    id: string;
    email: string;
    role: Role;
    token: string;
    status: "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";
    invitedByName: string;
    expiresAt: string;
    createdAt: string;
}
export interface InvoiceDTO {
    id: string;
    invoiceNumber: string;
    plan: Plan;
    amountCents: number;
    currency: string;
    status: "PAID" | "OPEN" | "VOID" | "UNCOLLECTIBLE";
    periodStart: string;
    periodEnd: string;
    paidAt: string | null;
    hostedUrl: string | null;
    createdAt: string;
}
export interface AnalyticsPointDTO {
    date: string;
    aiRequests: number;
    apiCalls: number;
    activeActions: number;
}
export interface FeatureFlagStatusDTO {
    key: string;
    label: string;
    description: string;
    minPlan: Plan;
    enabled: boolean;
}
export interface AnalyticsDTO {
    workspaceSlug: string;
    plan: Plan;
    rateLimitPerMinute: number;
    usage: UsageMeterDTO[];
    series: AnalyticsPointDTO[];
    featureFlags: FeatureFlagStatusDTO[];
    auditBreakdown: Array<{
        action: string;
        count: number;
    }>;
    totals: {
        projects: number;
        members: number;
        pendingInvites: number;
        invoicesPaid: number;
    };
}
export interface AdminOverviewDTO {
    totals: {
        users: number;
        workspaces: number;
        activeSubscriptions: number;
        pastDueSubscriptions: number;
        estimatedMrrUsd: number;
        totalAiRequests: number;
        totalApiCalls: number;
        totalInvoicesRevenueCents: number;
    };
    planDistribution: Array<{
        plan: Plan;
        count: number;
    }>;
    workspaces: Array<{
        id: string;
        name: string;
        slug: string;
        plan: Plan;
        status: SubscriptionStatus;
        memberCount: number;
        projectCount: number;
        createdAt: string;
    }>;
    recentWebhooks: Array<{
        id: string;
        eventId: string;
        eventType: string;
        processedAt: string;
    }>;
}
