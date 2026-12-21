import type { NextFunction, Request, Response } from "express";
import { isWorkspaceReadOnly, type Plan, type Role, type SubscriptionStatus } from "@saas/shared";
import { AppError } from "../lib/errors";
import { prisma } from "../lib/prisma";

/**
 * Resolves the active tenant from `:workspaceSlug` (or `x-workspace-id`)
 * and verifies that the authenticated user is a member of that workspace.
 *
 * Returning 404 (not 403) when non-members probe another tenant prevents
 * cross-tenant IDOR workspace enumeration.
 */
export async function workspaceContext(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.auth) {
      return next(AppError.unauthorized());
    }

    const workspaceSlug =
      typeof req.params.workspaceSlug === "string"
        ? req.params.workspaceSlug
        : undefined;
    const headerWorkspaceId = req.headers["x-workspace-id"];
    const workspaceId =
      typeof headerWorkspaceId === "string" ? headerWorkspaceId : undefined;

    if (!workspaceSlug && !workspaceId) {
      return next(AppError.badRequest("Workspace identifier is required"));
    }

    const membership = await prisma.workspaceMember.findFirst({
      where: {
        userId: req.auth.userId,
        workspace: workspaceSlug ? { slug: workspaceSlug } : { id: workspaceId },
      },
      include: {
        workspace: {
          include: {
            subscription: true,
          },
        },
      },
    });

    if (!membership) {
      return next(AppError.notFound("Workspace not found or access denied", "WORKSPACE_NOT_FOUND"));
    }

    const subscription = membership.workspace.subscription;
    const plan = (subscription?.plan ?? "FREE") as Plan;
    const status = (subscription?.status ?? "ACTIVE") as SubscriptionStatus;

    req.workspace = {
      id: membership.workspace.id,
      slug: membership.workspace.slug,
      name: membership.workspace.name,
      role: membership.role as Role,
      plan,
      subscriptionStatus: status,
      isReadOnly: isWorkspaceReadOnly(status),
    };

    return next();
  } catch (err) {
    return next(err);
  }
}
