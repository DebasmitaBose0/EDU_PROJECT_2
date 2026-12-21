import { z } from "zod";
export declare const emailSchema: z.ZodString;
export declare const passwordSchema: z.ZodString;
export declare const slugSchema: z.ZodString;
export declare const registerSchema: z.ZodObject<{
    name: z.ZodString;
    email: z.ZodString;
    password: z.ZodString;
    workspaceName: z.ZodString;
}, "strip", z.ZodTypeAny, {
    name: string;
    email: string;
    password: string;
    workspaceName: string;
}, {
    name: string;
    email: string;
    password: string;
    workspaceName: string;
}>;
export declare const loginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
export declare const createWorkspaceSchema: z.ZodObject<{
    name: z.ZodString;
    slug: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    slug?: string | undefined;
}, {
    name: string;
    slug?: string | undefined;
}>;
export declare const updateWorkspaceSchema: z.ZodObject<{
    name: z.ZodString;
}, "strip", z.ZodTypeAny, {
    name: string;
}, {
    name: string;
}>;
export declare const inviteMemberSchema: z.ZodObject<{
    email: z.ZodString;
    role: z.ZodDefault<z.ZodEnum<["OWNER", "ADMIN", "MEMBER"]>>;
    name: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    email: string;
    role: "OWNER" | "ADMIN" | "MEMBER";
    name?: string | undefined;
}, {
    email: string;
    name?: string | undefined;
    role?: "OWNER" | "ADMIN" | "MEMBER" | undefined;
}>;
export declare const updateMemberRoleSchema: z.ZodObject<{
    role: z.ZodEnum<["OWNER", "ADMIN", "MEMBER"]>;
}, "strip", z.ZodTypeAny, {
    role: "OWNER" | "ADMIN" | "MEMBER";
}, {
    role: "OWNER" | "ADMIN" | "MEMBER";
}>;
export declare const createProjectSchema: z.ZodObject<{
    name: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    description?: string | undefined;
}, {
    name: string;
    description?: string | undefined;
}>;
export declare const aiRequestSchema: z.ZodObject<{
    prompt: z.ZodString;
    units: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    prompt: string;
    units: number;
}, {
    prompt: string;
    units?: number | undefined;
}>;
export declare const changePlanSchema: z.ZodObject<{
    plan: z.ZodEnum<["FREE", "PRO", "TEAM"]>;
}, "strip", z.ZodTypeAny, {
    plan: "FREE" | "PRO" | "TEAM";
}, {
    plan: "FREE" | "PRO" | "TEAM";
}>;
export declare const billingWebhookEventSchema: z.ZodObject<{
    eventId: z.ZodString;
    type: z.ZodEnum<["subscription.created", "subscription.updated", "subscription.past_due", "subscription.cancelled", "subscription.reactivated"]>;
    createdAt: z.ZodOptional<z.ZodString>;
    data: z.ZodObject<{
        workspaceId: z.ZodString;
        plan: z.ZodEnum<["FREE", "PRO", "TEAM"]>;
        status: z.ZodEnum<["TRIALING", "ACTIVE", "PAST_DUE", "CANCELLED"]>;
        currentPeriodEnd: z.ZodString;
        gracePeriodEndsAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        stripeCustomerId: z.ZodOptional<z.ZodString>;
        stripeSubscriptionId: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        status: "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELLED";
        plan: "FREE" | "PRO" | "TEAM";
        workspaceId: string;
        currentPeriodEnd: string;
        gracePeriodEndsAt?: string | null | undefined;
        stripeCustomerId?: string | undefined;
        stripeSubscriptionId?: string | undefined;
    }, {
        status: "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELLED";
        plan: "FREE" | "PRO" | "TEAM";
        workspaceId: string;
        currentPeriodEnd: string;
        gracePeriodEndsAt?: string | null | undefined;
        stripeCustomerId?: string | undefined;
        stripeSubscriptionId?: string | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "subscription.created" | "subscription.updated" | "subscription.past_due" | "subscription.cancelled" | "subscription.reactivated";
    eventId: string;
    data: {
        status: "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELLED";
        plan: "FREE" | "PRO" | "TEAM";
        workspaceId: string;
        currentPeriodEnd: string;
        gracePeriodEndsAt?: string | null | undefined;
        stripeCustomerId?: string | undefined;
        stripeSubscriptionId?: string | undefined;
    };
    createdAt?: string | undefined;
}, {
    type: "subscription.created" | "subscription.updated" | "subscription.past_due" | "subscription.cancelled" | "subscription.reactivated";
    eventId: string;
    data: {
        status: "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELLED";
        plan: "FREE" | "PRO" | "TEAM";
        workspaceId: string;
        currentPeriodEnd: string;
        gracePeriodEndsAt?: string | null | undefined;
        stripeCustomerId?: string | undefined;
        stripeSubscriptionId?: string | undefined;
    };
    createdAt?: string | undefined;
}>;
export declare const usageQuerySchema: z.ZodObject<{
    metric: z.ZodOptional<z.ZodEnum<["AI_REQUESTS", "API_CALLS", "PROJECTS", "SEATS"]>>;
}, "strip", z.ZodTypeAny, {
    metric?: "AI_REQUESTS" | "API_CALLS" | "PROJECTS" | "SEATS" | undefined;
}, {
    metric?: "AI_REQUESTS" | "API_CALLS" | "PROJECTS" | "SEATS" | undefined;
}>;
export declare const createInvitationSchema: z.ZodObject<{
    email: z.ZodString;
    role: z.ZodDefault<z.ZodEnum<["OWNER", "ADMIN", "MEMBER"]>>;
}, "strip", z.ZodTypeAny, {
    email: string;
    role: "OWNER" | "ADMIN" | "MEMBER";
}, {
    email: string;
    role?: "OWNER" | "ADMIN" | "MEMBER" | undefined;
}>;
export declare const acceptInvitationSchema: z.ZodObject<{
    token: z.ZodString;
    name: z.ZodOptional<z.ZodString>;
    password: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    token: string;
    name?: string | undefined;
    password?: string | undefined;
}, {
    token: string;
    name?: string | undefined;
    password?: string | undefined;
}>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type AiRequestInput = z.infer<typeof aiRequestSchema>;
export type ChangePlanInput = z.infer<typeof changePlanSchema>;
export type BillingWebhookPayload = z.infer<typeof billingWebhookEventSchema>;
