"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PLAN_FEATURES = exports.FEATURE_FLAG_META = exports.FEATURE_FLAGS = exports.TIER_RATE_LIMITS = exports.READ_ONLY_STATUSES = exports.PLAN_LIMITS = exports.USAGE_METRICS = exports.SUBSCRIPTION_STATUSES = exports.PLANS = exports.ROLE_HIERARCHY = exports.ROLES = void 0;
exports.hasRequiredRole = hasRequiredRole;
exports.canManageRole = canManageRole;
exports.isWorkspaceReadOnly = isWorkspaceReadOnly;
exports.hasFeature = hasFeature;
exports.ROLES = ["OWNER", "ADMIN", "MEMBER"];
exports.ROLE_HIERARCHY = {
    MEMBER: 1,
    ADMIN: 2,
    OWNER: 3,
};
function hasRequiredRole(userRole, allowedRoles) {
    return allowedRoles.includes(userRole);
}
function canManageRole(actorRole, targetRole) {
    if (actorRole === "OWNER")
        return true;
    if (actorRole === "ADMIN")
        return targetRole === "MEMBER";
    return false;
}
exports.PLANS = ["FREE", "PRO", "TEAM"];
exports.SUBSCRIPTION_STATUSES = [
    "TRIALING",
    "ACTIVE",
    "PAST_DUE",
    "CANCELLED",
];
exports.USAGE_METRICS = [
    "AI_REQUESTS",
    "API_CALLS",
    "PROJECTS",
    "SEATS",
];
exports.PLAN_LIMITS = {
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
exports.READ_ONLY_STATUSES = [
    "PAST_DUE",
    "CANCELLED",
];
function isWorkspaceReadOnly(status) {
    return exports.READ_ONLY_STATUSES.includes(status);
}
/**
 * Per-tier API rate limits (requests per minute per workspace).
 */
exports.TIER_RATE_LIMITS = {
    FREE: { requestsPerMinute: 30, label: "30 req/min" },
    PRO: { requestsPerMinute: 120, label: "120 req/min" },
    TEAM: { requestsPerMinute: 600, label: "600 req/min" },
};
/**
 * Tier-gated feature flags across the SaaS platform.
 */
exports.FEATURE_FLAGS = [
    "BASIC_DASHBOARD",
    "AUDIT_LOGS",
    "ADVANCED_ANALYTICS",
    "EMAIL_NOTIFICATIONS",
    "STRIPE_BILLING_PORTAL",
    "CUSTOM_BRANDING",
    "SSO_READY",
    "PRIORITY_SUPPORT",
];
exports.FEATURE_FLAG_META = {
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
exports.PLAN_FEATURES = {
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
function hasFeature(plan, flag) {
    return exports.PLAN_FEATURES[plan].includes(flag);
}
//# sourceMappingURL=constants.js.map