module.exports = {

"[project]/packages/shared/dist/constants.js [app-ssr] (ecmascript)": (function(__turbopack_context__) {

var { r: __turbopack_require__, f: __turbopack_module_context__, i: __turbopack_import__, s: __turbopack_esm__, v: __turbopack_export_value__, n: __turbopack_export_namespace__, c: __turbopack_cache__, M: __turbopack_modules__, l: __turbopack_load__, j: __turbopack_dynamic__, P: __turbopack_resolve_absolute_path__, U: __turbopack_relative_url__, R: __turbopack_resolve_module_id_path__, b: __turbopack_worker_blob_url__, g: global, __dirname, x: __turbopack_external_require__, y: __turbopack_external_import__, m: module, e: exports, t: __turbopack_require_real__ } = __turbopack_context__;
{
"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
exports.PLAN_FEATURES = exports.FEATURE_FLAG_META = exports.FEATURE_FLAGS = exports.TIER_RATE_LIMITS = exports.READ_ONLY_STATUSES = exports.PLAN_LIMITS = exports.USAGE_METRICS = exports.SUBSCRIPTION_STATUSES = exports.PLANS = exports.ROLE_HIERARCHY = exports.ROLES = void 0;
exports.hasRequiredRole = hasRequiredRole;
exports.canManageRole = canManageRole;
exports.isWorkspaceReadOnly = isWorkspaceReadOnly;
exports.hasFeature = hasFeature;
exports.ROLES = [
    "OWNER",
    "ADMIN",
    "MEMBER"
];
exports.ROLE_HIERARCHY = {
    MEMBER: 1,
    ADMIN: 2,
    OWNER: 3
};
function hasRequiredRole(userRole, allowedRoles) {
    return allowedRoles.includes(userRole);
}
function canManageRole(actorRole, targetRole) {
    if (actorRole === "OWNER") return true;
    if (actorRole === "ADMIN") return targetRole === "MEMBER";
    return false;
}
exports.PLANS = [
    "FREE",
    "PRO",
    "TEAM"
];
exports.SUBSCRIPTION_STATUSES = [
    "TRIALING",
    "ACTIVE",
    "PAST_DUE",
    "CANCELLED"
];
exports.USAGE_METRICS = [
    "AI_REQUESTS",
    "API_CALLS",
    "PROJECTS",
    "SEATS"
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
            SEATS: 3
        },
        features: [
            "Up to 3 workspace members",
            "2 projects",
            "20 AI requests / month",
            "500 API calls / month"
        ]
    },
    PRO: {
        name: "Pro",
        priceMonthlyUsd: 29,
        description: "For growing teams shipping AI-powered products.",
        limits: {
            AI_REQUESTS: 500,
            API_CALLS: 25_000,
            PROJECTS: 20,
            SEATS: 10
        },
        features: [
            "Up to 10 workspace members",
            "20 projects",
            "500 AI requests / month",
            "25,000 API calls / month",
            "Audit logs & RBAC"
        ]
    },
    TEAM: {
        name: "Team",
        priceMonthlyUsd: 99,
        description: "For multi-squad organizations requiring high quotas.",
        limits: {
            AI_REQUESTS: 5_000,
            API_CALLS: 250_000,
            PROJECTS: 100,
            SEATS: 50
        },
        features: [
            "Up to 50 workspace members",
            "100 projects",
            "5,000 AI requests / month",
            "250,000 API calls / month",
            "Priority support & extended audit retention"
        ]
    }
};
exports.READ_ONLY_STATUSES = [
    "PAST_DUE",
    "CANCELLED"
];
function isWorkspaceReadOnly(status) {
    return exports.READ_ONLY_STATUSES.includes(status);
}
/**
 * Per-tier API rate limits (requests per minute per workspace).
 */ exports.TIER_RATE_LIMITS = {
    FREE: {
        requestsPerMinute: 30,
        label: "30 req/min"
    },
    PRO: {
        requestsPerMinute: 120,
        label: "120 req/min"
    },
    TEAM: {
        requestsPerMinute: 600,
        label: "600 req/min"
    }
};
/**
 * Tier-gated feature flags across the SaaS platform.
 */ exports.FEATURE_FLAGS = [
    "BASIC_DASHBOARD",
    "AUDIT_LOGS",
    "ADVANCED_ANALYTICS",
    "EMAIL_NOTIFICATIONS",
    "STRIPE_BILLING_PORTAL",
    "CUSTOM_BRANDING",
    "SSO_READY",
    "PRIORITY_SUPPORT"
];
exports.FEATURE_FLAG_META = {
    BASIC_DASHBOARD: {
        label: "Workspace Dashboard",
        description: "Core overview, projects CRUD, and usage meters.",
        minPlan: "FREE"
    },
    EMAIL_NOTIFICATIONS: {
        label: "Email Notifications",
        description: "Automated invites, quota alerts, and billing receipts.",
        minPlan: "FREE"
    },
    AUDIT_LOGS: {
        label: "Audit Logs",
        description: "Immutable workspace activity trail for compliance.",
        minPlan: "PRO"
    },
    ADVANCED_ANALYTICS: {
        label: "Advanced Analytics",
        description: "Time-series usage trends and per-member breakdowns.",
        minPlan: "PRO"
    },
    STRIPE_BILLING_PORTAL: {
        label: "Stripe Billing Portal",
        description: "Self-serve invoices, payment methods, and cancellations.",
        minPlan: "PRO"
    },
    CUSTOM_BRANDING: {
        label: "Custom Branding",
        description: "White-label workspace badges and custom email sender.",
        minPlan: "TEAM"
    },
    SSO_READY: {
        label: "SSO / SAML Ready",
        description: "Enterprise identity federation and SCIM provisioning.",
        minPlan: "TEAM"
    },
    PRIORITY_SUPPORT: {
        label: "Priority Support",
        description: "Dedicated SLA and priority incident response.",
        minPlan: "TEAM"
    }
};
exports.PLAN_FEATURES = {
    FREE: [
        "BASIC_DASHBOARD",
        "EMAIL_NOTIFICATIONS"
    ],
    PRO: [
        "BASIC_DASHBOARD",
        "EMAIL_NOTIFICATIONS",
        "AUDIT_LOGS",
        "ADVANCED_ANALYTICS",
        "STRIPE_BILLING_PORTAL"
    ],
    TEAM: [
        "BASIC_DASHBOARD",
        "EMAIL_NOTIFICATIONS",
        "AUDIT_LOGS",
        "ADVANCED_ANALYTICS",
        "STRIPE_BILLING_PORTAL",
        "CUSTOM_BRANDING",
        "SSO_READY",
        "PRIORITY_SUPPORT"
    ]
};
function hasFeature(plan, flag) {
    return exports.PLAN_FEATURES[plan].includes(flag);
} //# sourceMappingURL=constants.js.map
}}),
"[project]/packages/shared/dist/schemas.js [app-ssr] (ecmascript)": (function(__turbopack_context__) {

var { r: __turbopack_require__, f: __turbopack_module_context__, i: __turbopack_import__, s: __turbopack_esm__, v: __turbopack_export_value__, n: __turbopack_export_namespace__, c: __turbopack_cache__, M: __turbopack_modules__, l: __turbopack_load__, j: __turbopack_dynamic__, P: __turbopack_resolve_absolute_path__, U: __turbopack_relative_url__, R: __turbopack_resolve_module_id_path__, b: __turbopack_worker_blob_url__, g: global, __dirname, x: __turbopack_external_require__, y: __turbopack_external_import__, m: module, e: exports, t: __turbopack_require_real__ } = __turbopack_context__;
{
"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
exports.acceptInvitationSchema = exports.createInvitationSchema = exports.usageQuerySchema = exports.billingWebhookEventSchema = exports.changePlanSchema = exports.aiRequestSchema = exports.createProjectSchema = exports.updateMemberRoleSchema = exports.inviteMemberSchema = exports.updateWorkspaceSchema = exports.createWorkspaceSchema = exports.loginSchema = exports.registerSchema = exports.slugSchema = exports.passwordSchema = exports.emailSchema = void 0;
const zod_1 = __turbopack_require__("[project]/node_modules/zod/index.cjs [app-ssr] (ecmascript)");
const constants_1 = __turbopack_require__("[project]/packages/shared/dist/constants.js [app-ssr] (ecmascript)");
exports.emailSchema = zod_1.z.string().trim().toLowerCase().email("Enter a valid email address");
exports.passwordSchema = zod_1.z.string().min(8, "Password must be at least 8 characters").max(128, "Password is too long");
exports.slugSchema = zod_1.z.string().trim().toLowerCase().min(2, "Slug must be at least 2 characters").max(48, "Slug must be at most 48 characters").regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens only");
exports.registerSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2, "Name must be at least 2 characters").max(80),
    email: exports.emailSchema,
    password: exports.passwordSchema,
    workspaceName: zod_1.z.string().trim().min(2, "Workspace name is required").max(80)
});
exports.loginSchema = zod_1.z.object({
    email: exports.emailSchema,
    password: zod_1.z.string().min(1, "Password is required")
});
exports.createWorkspaceSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2, "Workspace name must be at least 2 characters").max(80),
    slug: exports.slugSchema.optional()
});
exports.updateWorkspaceSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2).max(80)
});
exports.inviteMemberSchema = zod_1.z.object({
    email: exports.emailSchema,
    role: zod_1.z.enum(constants_1.ROLES).default("MEMBER"),
    name: zod_1.z.string().trim().min(2).max(80).optional()
});
exports.updateMemberRoleSchema = zod_1.z.object({
    role: zod_1.z.enum(constants_1.ROLES)
});
exports.createProjectSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2, "Project name must be at least 2 characters").max(80),
    description: zod_1.z.string().trim().max(280).optional()
});
exports.aiRequestSchema = zod_1.z.object({
    prompt: zod_1.z.string().trim().min(3, "Prompt must be at least 3 characters").max(500),
    units: zod_1.z.number().int().min(1).max(20).default(1)
});
exports.changePlanSchema = zod_1.z.object({
    plan: zod_1.z.enum(constants_1.PLANS)
});
exports.billingWebhookEventSchema = zod_1.z.object({
    eventId: zod_1.z.string().min(4),
    type: zod_1.z.enum([
        "subscription.created",
        "subscription.updated",
        "subscription.past_due",
        "subscription.cancelled",
        "subscription.reactivated"
    ]),
    createdAt: zod_1.z.string().datetime().optional(),
    data: zod_1.z.object({
        workspaceId: zod_1.z.string().min(1),
        plan: zod_1.z.enum(constants_1.PLANS),
        status: zod_1.z.enum(constants_1.SUBSCRIPTION_STATUSES),
        currentPeriodEnd: zod_1.z.string().datetime(),
        gracePeriodEndsAt: zod_1.z.string().datetime().nullable().optional(),
        stripeCustomerId: zod_1.z.string().optional(),
        stripeSubscriptionId: zod_1.z.string().optional()
    })
});
exports.usageQuerySchema = zod_1.z.object({
    metric: zod_1.z.enum(constants_1.USAGE_METRICS).optional()
});
exports.createInvitationSchema = zod_1.z.object({
    email: exports.emailSchema,
    role: zod_1.z.enum(constants_1.ROLES).default("MEMBER")
});
exports.acceptInvitationSchema = zod_1.z.object({
    token: zod_1.z.string().min(8, "Invalid invitation token"),
    name: zod_1.z.string().trim().min(2).max(80).optional(),
    password: exports.passwordSchema.optional()
}); //# sourceMappingURL=schemas.js.map
}}),
"[project]/packages/shared/dist/types.js [app-ssr] (ecmascript)": (function(__turbopack_context__) {

var { r: __turbopack_require__, f: __turbopack_module_context__, i: __turbopack_import__, s: __turbopack_esm__, v: __turbopack_export_value__, n: __turbopack_export_namespace__, c: __turbopack_cache__, M: __turbopack_modules__, l: __turbopack_load__, j: __turbopack_dynamic__, P: __turbopack_resolve_absolute_path__, U: __turbopack_relative_url__, R: __turbopack_resolve_module_id_path__, b: __turbopack_worker_blob_url__, g: global, __dirname, x: __turbopack_external_require__, y: __turbopack_external_import__, m: module, e: exports, t: __turbopack_require_real__ } = __turbopack_context__;
{
"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
}); //# sourceMappingURL=types.js.map
}}),
"[project]/packages/shared/dist/index.js [app-ssr] (ecmascript)": (function(__turbopack_context__) {

var { r: __turbopack_require__, f: __turbopack_module_context__, i: __turbopack_import__, s: __turbopack_esm__, v: __turbopack_export_value__, n: __turbopack_export_namespace__, c: __turbopack_cache__, M: __turbopack_modules__, l: __turbopack_load__, j: __turbopack_dynamic__, P: __turbopack_resolve_absolute_path__, U: __turbopack_relative_url__, R: __turbopack_resolve_module_id_path__, b: __turbopack_worker_blob_url__, g: global, __dirname, x: __turbopack_external_require__, y: __turbopack_external_import__, m: module, e: exports, t: __turbopack_require_real__ } = __turbopack_context__;
{
"use strict";
var __createBinding = this && this.__createBinding || (Object.create ? function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = {
            enumerable: true,
            get: function() {
                return m[k];
            }
        };
    }
    Object.defineProperty(o, k2, desc);
} : function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
});
var __exportStar = this && this.__exportStar || function(m, exports1) {
    for(var p in m)if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports1, p)) __createBinding(exports1, m, p);
};
Object.defineProperty(exports, "__esModule", {
    value: true
});
__exportStar(__turbopack_require__("[project]/packages/shared/dist/constants.js [app-ssr] (ecmascript)"), exports);
__exportStar(__turbopack_require__("[project]/packages/shared/dist/schemas.js [app-ssr] (ecmascript)"), exports);
__exportStar(__turbopack_require__("[project]/packages/shared/dist/types.js [app-ssr] (ecmascript)"), exports); //# sourceMappingURL=index.js.map
}}),
"[project]/apps/web/src/lib/api.ts [app-ssr] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { r: __turbopack_require__, f: __turbopack_module_context__, i: __turbopack_import__, s: __turbopack_esm__, v: __turbopack_export_value__, n: __turbopack_export_namespace__, c: __turbopack_cache__, M: __turbopack_modules__, l: __turbopack_load__, j: __turbopack_dynamic__, P: __turbopack_resolve_absolute_path__, U: __turbopack_relative_url__, R: __turbopack_resolve_module_id_path__, b: __turbopack_worker_blob_url__, g: global, __dirname, x: __turbopack_external_require__, y: __turbopack_external_import__, z: __turbopack_require_stub__ } = __turbopack_context__;
{
__turbopack_esm__({
    "API_URL": (()=>API_URL),
    "ApiError": (()=>ApiError),
    "apiFetch": (()=>apiFetch)
});
"use client";
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
class ApiError extends Error {
    status;
    code;
    details;
    constructor(status, code, message, details){
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
    }
}
let refreshPromise = null;
async function attemptRefresh() {
    if (!refreshPromise) {
        refreshPromise = fetch(`${API_URL}/auth/refresh`, {
            method: "POST",
            credentials: "include"
        }).then((res)=>res.ok).catch(()=>false).finally(()=>{
            refreshPromise = null;
        });
    }
    return refreshPromise;
}
async function apiFetch(path, options = {}, retryOn401 = true) {
    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...options.headers ?? {}
        }
    });
    if (response.status === 401 && retryOn401 && !path.startsWith("/auth/login") && !path.startsWith("/auth/register") && !path.startsWith("/auth/refresh")) {
        const refreshed = await attemptRefresh();
        if (refreshed) {
            return apiFetch(path, options, false);
        }
    }
    const text = await response.text();
    let data = null;
    if (text) {
        try {
            data = JSON.parse(text);
        } catch  {
            data = null;
        }
    }
    if (!response.ok) {
        const err = data?.error;
        throw new ApiError(response.status, err?.code ?? "REQUEST_FAILED", err?.message ?? (text && text.length < 200 ? text : `Request failed with status ${response.status}`), err?.details);
    }
    return data;
}
}}),
"[project]/apps/web/src/app/(auth)/login/page.tsx [app-ssr] (ecmascript)": ((__turbopack_context__) => {
"use strict";

var { r: __turbopack_require__, f: __turbopack_module_context__, i: __turbopack_import__, s: __turbopack_esm__, v: __turbopack_export_value__, n: __turbopack_export_namespace__, c: __turbopack_cache__, M: __turbopack_modules__, l: __turbopack_load__, j: __turbopack_dynamic__, P: __turbopack_resolve_absolute_path__, U: __turbopack_relative_url__, R: __turbopack_resolve_module_id_path__, b: __turbopack_worker_blob_url__, g: global, __dirname, x: __turbopack_external_require__, y: __turbopack_external_import__, z: __turbopack_require_stub__ } = __turbopack_context__;
{
__turbopack_esm__({
    "default": (()=>LoginPage)
});
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_import__("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_import__("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_import__("[project]/node_modules/next/navigation.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_import__("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_import__("[project]/packages/shared/dist/index.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_import__("[project]/apps/web/src/lib/api.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$layers$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Layers$3e$__ = __turbopack_import__("[project]/node_modules/lucide-react/dist/esm/icons/layers.js [app-ssr] (ecmascript) <export default as Layers>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$loader$2d$circle$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Loader2$3e$__ = __turbopack_import__("[project]/node_modules/lucide-react/dist/esm/icons/loader-circle.js [app-ssr] (ecmascript) <export default as Loader2>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$shield$2d$check$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__ShieldCheck$3e$__ = __turbopack_import__("[project]/node_modules/lucide-react/dist/esm/icons/shield-check.js [app-ssr] (ecmascript) <export default as ShieldCheck>");
"use client";
;
;
;
;
;
;
;
function LoginPage() {
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRouter"])();
    const [email, setEmail] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("alice@acme.dev");
    const [password, setPassword] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("Password123!");
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [loading, setLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    async function handleSubmit(e) {
        e.preventDefault();
        setError(null);
        const parsed = __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["loginSchema"].safeParse({
            email,
            password
        });
        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message ?? "Please check your credentials.");
            return;
        }
        setLoading(true);
        try {
            const res = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])("/auth/login", {
                method: "POST",
                body: JSON.stringify(parsed.data)
            });
            router.push(res.defaultWorkspaceSlug ? `/${res.defaultWorkspaceSlug}` : "/");
            router.refresh();
        } catch (err) {
            setError(err instanceof __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ApiError"] ? err.message : "Unable to sign in.");
        } finally{
            setLoading(false);
        }
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "w-full max-w-md space-y-6",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "text-center",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$layers$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Layers$3e$__["Layers"], {
                                className: "h-6 w-6"
                            }, void 0, false, {
                                fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                lineNumber: 47,
                                columnNumber: 13
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                            lineNumber: 46,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                            className: "mt-4 text-2xl font-semibold tracking-tight text-slate-900",
                            children: "Sign in to PulseStack"
                        }, void 0, false, {
                            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                            lineNumber: 49,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "mt-1 text-sm text-slate-500",
                            children: "Multi-tenant workspace dashboard with RBAC & metered billing"
                        }, void 0, false, {
                            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                            lineNumber: 52,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                    lineNumber: 45,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                    onSubmit: handleSubmit,
                    className: "space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm",
                    children: [
                        error && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700",
                            children: error
                        }, void 0, false, {
                            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                            lineNumber: 62,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                    className: "mb-1.5 block text-sm font-medium text-slate-700",
                                    children: "Email address"
                                }, void 0, false, {
                                    fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                    lineNumber: 68,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                    type: "email",
                                    value: email,
                                    onChange: (e)=>setEmail(e.target.value),
                                    placeholder: "you@company.com",
                                    className: "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20",
                                    required: true
                                }, void 0, false, {
                                    fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                    lineNumber: 71,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                            lineNumber: 67,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                    className: "mb-1.5 block text-sm font-medium text-slate-700",
                                    children: "Password"
                                }, void 0, false, {
                                    fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                    lineNumber: 82,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                    type: "password",
                                    value: password,
                                    onChange: (e)=>setPassword(e.target.value),
                                    className: "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20",
                                    required: true
                                }, void 0, false, {
                                    fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                    lineNumber: 85,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                            lineNumber: 81,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "submit",
                            disabled: loading,
                            className: "flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-60",
                            children: [
                                loading && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$loader$2d$circle$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__Loader2$3e$__["Loader2"], {
                                    className: "h-4 w-4 animate-spin"
                                }, void 0, false, {
                                    fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                    lineNumber: 99,
                                    columnNumber: 25
                                }, this),
                                "Sign in"
                            ]
                        }, void 0, true, {
                            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                            lineNumber: 94,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "text-center text-sm text-slate-500",
                            children: [
                                "New here?",
                                " ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                                    href: "/register",
                                    className: "font-medium text-brand-600 hover:underline",
                                    children: "Create an account"
                                }, void 0, false, {
                                    fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                    lineNumber: 105,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                            lineNumber: 103,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                    lineNumber: 57,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "rounded-xl border border-slate-200 bg-white/80 p-4 text-xs text-slate-600",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mb-2 flex items-center gap-1.5 font-medium text-slate-700",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$shield$2d$check$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__default__as__ShieldCheck$3e$__["ShieldCheck"], {
                                    className: "h-4 w-4 text-brand-600"
                                }, void 0, false, {
                                    fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                    lineNumber: 113,
                                    columnNumber: 13
                                }, this),
                                "Seeded Demo Accounts (password: ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("code", {
                                    children: "Password123!"
                                }, void 0, false, {
                                    fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                    lineNumber: 114,
                                    columnNumber: 45
                                }, this),
                                ")"
                            ]
                        }, void 0, true, {
                            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                            lineNumber: 112,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "space-y-1 font-mono text-[11px]",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "flex justify-between",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            children: "alice@acme.dev"
                                        }, void 0, false, {
                                            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                            lineNumber: 118,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "text-slate-400",
                                            children: "OWNER (acme-ai) / ADMIN (northstar-ops)"
                                        }, void 0, false, {
                                            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                            lineNumber: 119,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                    lineNumber: 117,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "flex justify-between",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            children: "ben@acme.dev"
                                        }, void 0, false, {
                                            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                            lineNumber: 122,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "text-slate-400",
                                            children: "ADMIN (acme-ai)"
                                        }, void 0, false, {
                                            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                            lineNumber: 123,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                    lineNumber: 121,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "flex justify-between",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            children: "clara@acme.dev"
                                        }, void 0, false, {
                                            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                            lineNumber: 126,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "text-slate-400",
                                            children: "MEMBER (acme-ai) / OWNER (northstar-ops)"
                                        }, void 0, false, {
                                            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                            lineNumber: 127,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                                    lineNumber: 125,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                            lineNumber: 116,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
                    lineNumber: 111,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
            lineNumber: 44,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/apps/web/src/app/(auth)/login/page.tsx",
        lineNumber: 43,
        columnNumber: 5
    }, this);
}
}}),
"[project]/apps/web/src/app/(auth)/login/page.tsx [app-rsc] (ecmascript, Next.js server component, client modules ssr)": ((__turbopack_context__) => {

var { r: __turbopack_require__, f: __turbopack_module_context__, i: __turbopack_import__, s: __turbopack_esm__, v: __turbopack_export_value__, n: __turbopack_export_namespace__, c: __turbopack_cache__, M: __turbopack_modules__, l: __turbopack_load__, j: __turbopack_dynamic__, P: __turbopack_resolve_absolute_path__, U: __turbopack_relative_url__, R: __turbopack_resolve_module_id_path__, b: __turbopack_worker_blob_url__, g: global, __dirname, t: __turbopack_require_real__ } = __turbopack_context__;
{
}}),

};

//# sourceMappingURL=%5Bproject%5D__50900b._.js.map