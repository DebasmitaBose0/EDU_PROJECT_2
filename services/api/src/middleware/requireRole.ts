import type { NextFunction, Request, Response } from "express";
import { hasRequiredRole, type Role } from "@saas/shared";
import { AppError } from "../lib/errors";

/**
 * RBAC gate that must run after `authGuard` and `workspaceContext`.
 */
export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.workspace) {
      return next(AppError.unauthorized("Workspace context not initialized"));
    }

    if (!hasRequiredRole(req.workspace.role, allowedRoles)) {
      return next(
        AppError.forbidden(
          `This action requires one of the following roles: ${allowedRoles.join(", ")}`,
          "INSUFFICIENT_ROLE"
        )
      );
    }

    return next();
  };
}

/**
 * Blocks mutating workspace actions when the subscription is PAST_DUE or CANCELLED.
 * Billing updates and member removals remain allowed so owners can recover.
 */
export function requireWritableSubscription(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!req.workspace) {
    return next(AppError.unauthorized("Workspace context not initialized"));
  }

  if (req.workspace.isReadOnly) {
    return next(
      AppError.paymentRequired(
        `Workspace is in read-only mode because subscription status is ${req.workspace.subscriptionStatus}. Update billing to resume write operations.`,
        { status: req.workspace.subscriptionStatus, plan: req.workspace.plan }
      )
    );
  }

  return next();
}
