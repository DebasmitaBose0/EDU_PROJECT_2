import { z } from "zod";
import { PLANS, ROLES, SUBSCRIPTION_STATUSES, USAGE_METRICS } from "./constants";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address");
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password is too long");

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug must be at least 2 characters")
  .max(48, "Slug must be at most 48 characters")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens only");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: emailSchema,
  password: passwordSchema,
  workspaceName: z.string().trim().min(2, "Workspace name is required").max(80),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2, "Workspace name must be at least 2 characters").max(80),
  slug: slugSchema.optional(),
});

export const updateWorkspaceSchema = z.object({
  name: z.string().trim().min(2).max(80),
});

export const inviteMemberSchema = z.object({
  email: emailSchema,
  role: z.enum(ROLES).default("MEMBER"),
  name: z.string().trim().min(2).max(80).optional(),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(ROLES),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(2, "Project name must be at least 2 characters").max(80),
  description: z.string().trim().max(280).optional(),
});

export const aiRequestSchema = z.object({
  prompt: z.string().trim().min(3, "Prompt must be at least 3 characters").max(500),
  units: z.number().int().min(1).max(20).default(1),
});

export const changePlanSchema = z.object({
  plan: z.enum(PLANS),
});

export const billingWebhookEventSchema = z.object({
  eventId: z.string().min(4),
  type: z.enum([
    "subscription.created",
    "subscription.updated",
    "subscription.past_due",
    "subscription.cancelled",
    "subscription.reactivated",
  ]),
  createdAt: z.string().datetime().optional(),
  data: z.object({
    workspaceId: z.string().min(1),
    plan: z.enum(PLANS),
    status: z.enum(SUBSCRIPTION_STATUSES),
    currentPeriodEnd: z.string().datetime(),
    gracePeriodEndsAt: z.string().datetime().nullable().optional(),
    stripeCustomerId: z.string().optional(),
    stripeSubscriptionId: z.string().optional(),
  }),
});

export const usageQuerySchema = z.object({
  metric: z.enum(USAGE_METRICS).optional(),
});

export const createInvitationSchema = z.object({
  email: emailSchema,
  role: z.enum(ROLES).default("MEMBER"),
});

export const acceptInvitationSchema = z.object({
  token: z.string().min(8, "Invalid invitation token"),
  name: z.string().trim().min(2).max(80).optional(),
  password: passwordSchema.optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type AiRequestInput = z.infer<typeof aiRequestSchema>;
export type ChangePlanInput = z.infer<typeof changePlanSchema>;
export type BillingWebhookPayload = z.infer<typeof billingWebhookEventSchema>;
