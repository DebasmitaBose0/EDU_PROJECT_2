import { Router } from "express";
import {
  aiRequestSchema,
  changePlanSchema,
  createInvitationSchema,
  createProjectSchema,
  createWorkspaceSchema,
  inviteMemberSchema,
  updateMemberRoleSchema,
  updateWorkspaceSchema,
} from "@saas/shared";
import * as workspaceController from "../controllers/workspaceController";
import * as memberController from "../controllers/memberController";
import * as billingController from "../controllers/billingController";
import * as usageController from "../controllers/usageController";
import * as invitationController from "../controllers/invitationController";
import * as analyticsController from "../controllers/analyticsController";
import { authGuard } from "../middleware/authGuard";
import { workspaceContext } from "../middleware/workspaceContext";
import { requireRole, requireWritableSubscription } from "../middleware/requireRole";
import { tierRateLimiter } from "../middleware/rateLimiter";
import { validateBody } from "../middleware/validate";

export const workspaceRouter = Router();

// All workspace endpoints require authentication
workspaceRouter.use(authGuard);

workspaceRouter.get("/", workspaceController.listWorkspaces);
workspaceRouter.post("/", validateBody(createWorkspaceSchema), workspaceController.createWorkspace);

// Tenant-scoped routes with per-tier API rate limiting
const scoped = Router({ mergeParams: true });
scoped.use(workspaceContext);
scoped.use(tierRateLimiter);

// Dashboard overview & settings
scoped.get("/dashboard", workspaceController.getDashboard);
scoped.patch(
  "/",
  requireRole("OWNER", "ADMIN"),
  requireWritableSubscription,
  validateBody(updateWorkspaceSchema),
  workspaceController.updateWorkspace
);
scoped.delete("/", requireRole("OWNER"), workspaceController.deleteWorkspace);

// Members & RBAC
scoped.get("/members", memberController.listMembers);
scoped.post(
  "/members",
  requireRole("OWNER", "ADMIN"),
  requireWritableSubscription,
  validateBody(inviteMemberSchema),
  memberController.inviteMember
);
scoped.patch(
  "/members/:memberId/role",
  requireRole("OWNER", "ADMIN"),
  validateBody(updateMemberRoleSchema),
  memberController.updateMemberRole
);
scoped.delete(
  "/members/:memberId",
  requireRole("OWNER", "ADMIN"),
  memberController.removeMember
);

// Billing, Stripe Checkout/Portal & Invoices
scoped.get("/billing", billingController.getBilling);
scoped.get("/invoices", analyticsController.getInvoices);
scoped.post(
  "/billing/plan",
  requireRole("OWNER"),
  validateBody(changePlanSchema),
  billingController.changePlan
);
scoped.post(
  "/billing/checkout",
  requireRole("OWNER"),
  validateBody(changePlanSchema),
  billingController.createStripeCheckout
);
scoped.post(
  "/billing/portal",
  requireRole("OWNER"),
  billingController.createStripePortal
);

// Invitations
scoped.get("/invitations", invitationController.listInvitations);
scoped.post(
  "/invitations",
  requireRole("OWNER", "ADMIN"),
  requireWritableSubscription,
  validateBody(createInvitationSchema),
  invitationController.createInvitation
);
scoped.delete(
  "/invitations/:invitationId",
  requireRole("OWNER", "ADMIN"),
  invitationController.revokeInvitation
);

// Analytics & Feature Flags
scoped.get("/analytics", analyticsController.getAnalytics);

// Usage & Quota-enforced actions
scoped.get("/usage", usageController.getUsage);
scoped.post(
  "/usage/ai-request",
  requireWritableSubscription,
  validateBody(aiRequestSchema),
  usageController.runAiRequest
);
scoped.post(
  "/projects",
  requireRole("OWNER", "ADMIN", "MEMBER"),
  requireWritableSubscription,
  validateBody(createProjectSchema),
  usageController.createProject
);
scoped.delete(
  "/projects/:projectId",
  requireRole("OWNER", "ADMIN"),
  requireWritableSubscription,
  usageController.deleteProject
);

workspaceRouter.use("/:workspaceSlug", scoped);
