"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.acceptInvitationSchema = exports.createInvitationSchema = exports.usageQuerySchema = exports.billingWebhookEventSchema = exports.changePlanSchema = exports.aiRequestSchema = exports.createProjectSchema = exports.updateMemberRoleSchema = exports.inviteMemberSchema = exports.updateWorkspaceSchema = exports.createWorkspaceSchema = exports.loginSchema = exports.registerSchema = exports.slugSchema = exports.passwordSchema = exports.emailSchema = void 0;
const zod_1 = require("zod");
const constants_1 = require("./constants");
exports.emailSchema = zod_1.z.string().trim().toLowerCase().email("Enter a valid email address");
exports.passwordSchema = zod_1.z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long");
exports.slugSchema = zod_1.z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters")
    .max(48, "Slug must be at most 48 characters")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens only");
exports.registerSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2, "Name must be at least 2 characters").max(80),
    email: exports.emailSchema,
    password: exports.passwordSchema,
    workspaceName: zod_1.z.string().trim().min(2, "Workspace name is required").max(80),
});
exports.loginSchema = zod_1.z.object({
    email: exports.emailSchema,
    password: zod_1.z.string().min(1, "Password is required"),
});
exports.createWorkspaceSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2, "Workspace name must be at least 2 characters").max(80),
    slug: exports.slugSchema.optional(),
});
exports.updateWorkspaceSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2).max(80),
});
exports.inviteMemberSchema = zod_1.z.object({
    email: exports.emailSchema,
    role: zod_1.z.enum(constants_1.ROLES).default("MEMBER"),
    name: zod_1.z.string().trim().min(2).max(80).optional(),
});
exports.updateMemberRoleSchema = zod_1.z.object({
    role: zod_1.z.enum(constants_1.ROLES),
});
exports.createProjectSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2, "Project name must be at least 2 characters").max(80),
    description: zod_1.z.string().trim().max(280).optional(),
});
exports.aiRequestSchema = zod_1.z.object({
    prompt: zod_1.z.string().trim().min(3, "Prompt must be at least 3 characters").max(500),
    units: zod_1.z.number().int().min(1).max(20).default(1),
});
exports.changePlanSchema = zod_1.z.object({
    plan: zod_1.z.enum(constants_1.PLANS),
});
exports.billingWebhookEventSchema = zod_1.z.object({
    eventId: zod_1.z.string().min(4),
    type: zod_1.z.enum([
        "subscription.created",
        "subscription.updated",
        "subscription.past_due",
        "subscription.cancelled",
        "subscription.reactivated",
    ]),
    createdAt: zod_1.z.string().datetime().optional(),
    data: zod_1.z.object({
        workspaceId: zod_1.z.string().min(1),
        plan: zod_1.z.enum(constants_1.PLANS),
        status: zod_1.z.enum(constants_1.SUBSCRIPTION_STATUSES),
        currentPeriodEnd: zod_1.z.string().datetime(),
        gracePeriodEndsAt: zod_1.z.string().datetime().nullable().optional(),
        stripeCustomerId: zod_1.z.string().optional(),
        stripeSubscriptionId: zod_1.z.string().optional(),
    }),
});
exports.usageQuerySchema = zod_1.z.object({
    metric: zod_1.z.enum(constants_1.USAGE_METRICS).optional(),
});
exports.createInvitationSchema = zod_1.z.object({
    email: exports.emailSchema,
    role: zod_1.z.enum(constants_1.ROLES).default("MEMBER"),
});
exports.acceptInvitationSchema = zod_1.z.object({
    token: zod_1.z.string().min(8, "Invalid invitation token"),
    name: zod_1.z.string().trim().min(2).max(80).optional(),
    password: exports.passwordSchema.optional(),
});
//# sourceMappingURL=schemas.js.map