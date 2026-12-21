"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = requireRole;
exports.requireWritableSubscription = requireWritableSubscription;
const shared_1 = require("@saas/shared");
const errors_1 = require("../lib/errors");
/**
 * RBAC gate that must run after `authGuard` and `workspaceContext`.
 */
function requireRole(...allowedRoles) {
    return (req, _res, next) => {
        if (!req.workspace) {
            return next(errors_1.AppError.unauthorized("Workspace context not initialized"));
        }
        if (!(0, shared_1.hasRequiredRole)(req.workspace.role, allowedRoles)) {
            return next(errors_1.AppError.forbidden(`This action requires one of the following roles: ${allowedRoles.join(", ")}`, "INSUFFICIENT_ROLE"));
        }
        return next();
    };
}
/**
 * Blocks mutating workspace actions when the subscription is PAST_DUE or CANCELLED.
 * Billing updates and member removals remain allowed so owners can recover.
 */
function requireWritableSubscription(req, _res, next) {
    if (!req.workspace) {
        return next(errors_1.AppError.unauthorized("Workspace context not initialized"));
    }
    if (req.workspace.isReadOnly) {
        return next(errors_1.AppError.paymentRequired(`Workspace is in read-only mode because subscription status is ${req.workspace.subscriptionStatus}. Update billing to resume write operations.`, { status: req.workspace.subscriptionStatus, plan: req.workspace.plan }));
    }
    return next();
}
//# sourceMappingURL=requireRole.js.map