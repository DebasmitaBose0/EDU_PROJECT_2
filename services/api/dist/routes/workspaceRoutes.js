"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.workspaceRouter = void 0;
const express_1 = require("express");
const shared_1 = require("@saas/shared");
const workspaceController = __importStar(require("../controllers/workspaceController"));
const memberController = __importStar(require("../controllers/memberController"));
const billingController = __importStar(require("../controllers/billingController"));
const usageController = __importStar(require("../controllers/usageController"));
const invitationController = __importStar(require("../controllers/invitationController"));
const analyticsController = __importStar(require("../controllers/analyticsController"));
const authGuard_1 = require("../middleware/authGuard");
const workspaceContext_1 = require("../middleware/workspaceContext");
const requireRole_1 = require("../middleware/requireRole");
const rateLimiter_1 = require("../middleware/rateLimiter");
const validate_1 = require("../middleware/validate");
exports.workspaceRouter = (0, express_1.Router)();
// All workspace endpoints require authentication
exports.workspaceRouter.use(authGuard_1.authGuard);
exports.workspaceRouter.get("/", workspaceController.listWorkspaces);
exports.workspaceRouter.post("/", (0, validate_1.validateBody)(shared_1.createWorkspaceSchema), workspaceController.createWorkspace);
// Tenant-scoped routes with per-tier API rate limiting
const scoped = (0, express_1.Router)({ mergeParams: true });
scoped.use(workspaceContext_1.workspaceContext);
scoped.use(rateLimiter_1.tierRateLimiter);
// Dashboard overview & settings
scoped.get("/dashboard", workspaceController.getDashboard);
scoped.patch("/", (0, requireRole_1.requireRole)("OWNER", "ADMIN"), requireRole_1.requireWritableSubscription, (0, validate_1.validateBody)(shared_1.updateWorkspaceSchema), workspaceController.updateWorkspace);
scoped.delete("/", (0, requireRole_1.requireRole)("OWNER"), workspaceController.deleteWorkspace);
// Members & RBAC
scoped.get("/members", memberController.listMembers);
scoped.post("/members", (0, requireRole_1.requireRole)("OWNER", "ADMIN"), requireRole_1.requireWritableSubscription, (0, validate_1.validateBody)(shared_1.inviteMemberSchema), memberController.inviteMember);
scoped.patch("/members/:memberId/role", (0, requireRole_1.requireRole)("OWNER", "ADMIN"), (0, validate_1.validateBody)(shared_1.updateMemberRoleSchema), memberController.updateMemberRole);
scoped.delete("/members/:memberId", (0, requireRole_1.requireRole)("OWNER", "ADMIN"), memberController.removeMember);
// Billing, Stripe Checkout/Portal & Invoices
scoped.get("/billing", billingController.getBilling);
scoped.get("/invoices", analyticsController.getInvoices);
scoped.post("/billing/plan", (0, requireRole_1.requireRole)("OWNER"), (0, validate_1.validateBody)(shared_1.changePlanSchema), billingController.changePlan);
scoped.post("/billing/checkout", (0, requireRole_1.requireRole)("OWNER"), (0, validate_1.validateBody)(shared_1.changePlanSchema), billingController.createStripeCheckout);
scoped.post("/billing/portal", (0, requireRole_1.requireRole)("OWNER"), billingController.createStripePortal);
// Invitations
scoped.get("/invitations", invitationController.listInvitations);
scoped.post("/invitations", (0, requireRole_1.requireRole)("OWNER", "ADMIN"), requireRole_1.requireWritableSubscription, (0, validate_1.validateBody)(shared_1.createInvitationSchema), invitationController.createInvitation);
scoped.delete("/invitations/:invitationId", (0, requireRole_1.requireRole)("OWNER", "ADMIN"), invitationController.revokeInvitation);
// Analytics & Feature Flags
scoped.get("/analytics", analyticsController.getAnalytics);
// Usage & Quota-enforced actions
scoped.get("/usage", usageController.getUsage);
scoped.post("/usage/ai-request", requireRole_1.requireWritableSubscription, (0, validate_1.validateBody)(shared_1.aiRequestSchema), usageController.runAiRequest);
scoped.post("/projects", (0, requireRole_1.requireRole)("OWNER", "ADMIN", "MEMBER"), requireRole_1.requireWritableSubscription, (0, validate_1.validateBody)(shared_1.createProjectSchema), usageController.createProject);
scoped.delete("/projects/:projectId", (0, requireRole_1.requireRole)("OWNER", "ADMIN"), requireRole_1.requireWritableSubscription, usageController.deleteProject);
exports.workspaceRouter.use("/:workspaceSlug", scoped);
//# sourceMappingURL=workspaceRoutes.js.map