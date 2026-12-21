export declare const ROLES: readonly ["OWNER", "ADMIN", "MEMBER"];
export type Role = (typeof ROLES)[number];
export declare const ROLE_HIERARCHY: Record<Role, number>;
export declare function hasRequiredRole(userRole: Role, allowedRoles: readonly Role[]): boolean;
export declare function canManageRole(actorRole: Role, targetRole: Role): boolean;
export declare const PLANS: readonly ["FREE", "PRO", "TEAM"];
export type Plan = (typeof PLANS)[number];
export declare const SUBSCRIPTION_STATUSES: readonly ["TRIALING", "ACTIVE", "PAST_DUE", "CANCELLED"];
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];
export declare const USAGE_METRICS: readonly ["AI_REQUESTS", "API_CALLS", "PROJECTS", "SEATS"];
export type UsageMetric = (typeof USAGE_METRICS)[number];
export interface PlanLimits {
    name: string;
    priceMonthlyUsd: number;
    description: string;
    limits: Record<UsageMetric, number>;
    features: string[];
}
export declare const PLAN_LIMITS: Record<Plan, PlanLimits>;
export declare const READ_ONLY_STATUSES: readonly SubscriptionStatus[];
export declare function isWorkspaceReadOnly(status: SubscriptionStatus): boolean;
/**
 * Per-tier API rate limits (requests per minute per workspace).
 */
export declare const TIER_RATE_LIMITS: Record<Plan, {
    requestsPerMinute: number;
    label: string;
}>;
/**
 * Tier-gated feature flags across the SaaS platform.
 */
export declare const FEATURE_FLAGS: readonly ["BASIC_DASHBOARD", "AUDIT_LOGS", "ADVANCED_ANALYTICS", "EMAIL_NOTIFICATIONS", "STRIPE_BILLING_PORTAL", "CUSTOM_BRANDING", "SSO_READY", "PRIORITY_SUPPORT"];
export type FeatureFlag = (typeof FEATURE_FLAGS)[number];
export declare const FEATURE_FLAG_META: Record<FeatureFlag, {
    label: string;
    description: string;
    minPlan: Plan;
}>;
export declare const PLAN_FEATURES: Record<Plan, readonly FeatureFlag[]>;
export declare function hasFeature(plan: Plan, flag: FeatureFlag): boolean;
