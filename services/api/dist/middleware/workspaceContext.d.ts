import type { NextFunction, Request, Response } from "express";
/**
 * Resolves the active tenant from `:workspaceSlug` (or `x-workspace-id`)
 * and verifies that the authenticated user is a member of that workspace.
 *
 * Returning 404 (not 403) when non-members probe another tenant prevents
 * cross-tenant IDOR workspace enumeration.
 */
export declare function workspaceContext(req: Request, _res: Response, next: NextFunction): Promise<void>;
