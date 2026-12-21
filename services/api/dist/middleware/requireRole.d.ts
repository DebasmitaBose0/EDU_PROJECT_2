import type { NextFunction, Request, Response } from "express";
import { type Role } from "@saas/shared";
/**
 * RBAC gate that must run after `authGuard` and `workspaceContext`.
 */
export declare function requireRole(...allowedRoles: Role[]): (req: Request, _res: Response, next: NextFunction) => void;
/**
 * Blocks mutating workspace actions when the subscription is PAST_DUE or CANCELLED.
 * Billing updates and member removals remain allowed so owners can recover.
 */
export declare function requireWritableSubscription(req: Request, _res: Response, next: NextFunction): void;
