export const ROLES = ["OWNER", "ADMIN", "MEMBER"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_HIERARCHY: Record<Role, number> = {
  MEMBER: 1,
  ADMIN: 2,
  OWNER: 3,
};

export function hasRequiredRole(userRole: Role, allowedRoles: readonly Role[]): boolean {
  return allowedRoles.includes(userRole);
}

export function canManageRole(actorRole: Role, targetRole: Role): boolean {
  if (actorRole === "OWNER") return true;
  if (actorRole === "ADMIN") return targetRole === "MEMBER";
  return false;
}

export const PLANS = ["FREE", "PRO", "TEAM"] as const;
export type Plan = (typeof PLANS)[number];

export const SUBSCRIPTION_STATUSES = [
  "TRIALING",
  "ACTIVE",
  "PAST_DUE",
  "CANCELLED",
] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const USAGE_METRICS = [
  "AI_REQUESTS",
  "API_CALLS",
  "PROJECTS",
  "SEATS",
] as const;
export type UsageMetric = (typeof USAGE_METRICS)[number];

export interface PlanLimits {
  name: string;
  priceMonthlyUsd: number;
  description: string;
  limits: Record<UsageMetric, number>;
  features: string[];
}

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  FREE: {
    name: "Free",
    priceMonthlyUsd: 0,
    description: "For side projects and evaluating the platform.",
    limits: {
      AI_REQUESTS: 20,
      API_CALLS: 500,
      PROJECTS: 2,
      SEATS: 3,
    },
    features: [
      "Up to 3 workspace members",
      "2 projects",
      "20 AI requests / month",
      "500 API calls / month",
    ],
  },
  PRO: {
    name: "Pro",
    priceMonthlyUsd: 29,
    description: "For growing teams shipping AI-powered products.",
    limits: {
      AI_REQUESTS: 500,
      API_CALLS: 25_000,
      PROJECTS: 20,
      SEATS: 10,
    },
    features: [
      "Up to 10 workspace members",
      "20 projects",
      "500 AI requests / month",
      "25,000 API calls / month",
      "Audit logs & RBAC",
    ],
  },
  TEAM: {
    name: "Team",
    priceMonthlyUsd: 99,
    description: "For multi-squad organizations requiring high quotas.",
    limits: {
      AI_REQUESTS: 5_000,
      API_CALLS: 250_000,
      PROJECTS: 100,
      SEATS: 50,
    },
    features: [
      "Up to 50 workspace members",
      "100 projects",
      "5,000 AI requests / month",
      "250,000 API calls / month",
      "Priority support & extended audit retention",
    ],
  },
};

export const READ_ONLY_STATUSES: readonly SubscriptionStatus[] = [
  "PAST_DUE",
  "CANCELLED",
];

export function isWorkspaceReadOnly(status: SubscriptionStatus): boolean {
  return READ_ONLY_STATUSES.includes(status);
}

/**
 * Per-tier API rate limits (requests per minute per workspace).
 */
export const TIER_RATE_LIMITS: Record<Plan, { requestsPerMinute: number; label: string }> = {
  FREE: { requestsPerMinute: 30, label: "30 req/min" },
  PRO: { requestsPerMinute: 120, label: "120 req/min" },
  TEAM: { requestsPerMinute: 600, label: "600 req/min" },
};

/**
 * Tier-gated feature flags across the SaaS platform.
 */
export const FEATURE_FLAGS = [
  "BASIC_DASHBOARD",
  "AUDIT_LOGS",
  "ADVANCED_ANALYTICS",
  "EMAIL_NOTIFICATIONS",
  "STRIPE_BILLING_PORTAL",
  "CUSTOM_BRANDING",
  "SSO_READY",
  "PRIORITY_SUPPORT",
] as const;
export type FeatureFlag = (typeof FEATURE_FLAGS)[number];

export const FEATURE_FLAG_META: Record<
  FeatureFlag,
  { label: string; description: string; minPlan: Plan }
> = {
  BASIC_DASHBOARD: {
    label: "Workspace Dashboard",
    description: "Core overview, projects CRUD, and usage meters.",
    minPlan: "FREE",
  },
  EMAIL_NOTIFICATIONS: {
    label: "Email Notifications",
    description: "Automated invites, quota alerts, and billing receipts.",
    minPlan: "FREE",
  },
  AUDIT_LOGS: {
    label: "Audit Logs",
    description: "Immutable workspace activity trail for compliance.",
    minPlan: "PRO",
  },
  ADVANCED_ANALYTICS: {
    label: "Advanced Analytics",
    description: "Time-series usage trends and per-member breakdowns.",
    minPlan: "PRO",
  },
  STRIPE_BILLING_PORTAL: {
    label: "Stripe Billing Portal",
    description: "Self-serve invoices, payment methods, and cancellations.",
    minPlan: "PRO",
  },
  CUSTOM_BRANDING: {
    label: "Custom Branding",
    description: "White-label workspace badges and custom email sender.",
    minPlan: "TEAM",
  },
  SSO_READY: {
    label: "SSO / SAML Ready",
    description: "Enterprise identity federation and SCIM provisioning.",
    minPlan: "TEAM",
  },
  PRIORITY_SUPPORT: {
    label: "Priority Support",
    description: "Dedicated SLA and priority incident response.",
    minPlan: "TEAM",
  },
};

export const PLAN_FEATURES: Record<Plan, readonly FeatureFlag[]> = {
  FREE: ["BASIC_DASHBOARD", "EMAIL_NOTIFICATIONS"],
  PRO: [
    "BASIC_DASHBOARD",
    "EMAIL_NOTIFICATIONS",
    "AUDIT_LOGS",
    "ADVANCED_ANALYTICS",
    "STRIPE_BILLING_PORTAL",
  ],
  TEAM: [
    "BASIC_DASHBOARD",
    "EMAIL_NOTIFICATIONS",
    "AUDIT_LOGS",
    "ADVANCED_ANALYTICS",
    "STRIPE_BILLING_PORTAL",
    "CUSTOM_BRANDING",
    "SSO_READY",
    "PRIORITY_SUPPORT",
  ],
};

export function hasFeature(plan: Plan, flag: FeatureFlag): boolean {
  return PLAN_FEATURES[plan].includes(flag);
}

