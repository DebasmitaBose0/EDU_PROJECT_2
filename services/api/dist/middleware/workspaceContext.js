"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.workspaceContext = workspaceContext;
const shared_1 = require("@saas/shared");
const errors_1 = require("../lib/errors");
const prisma_1 = require("../lib/prisma");
/**
 * Resolves the active tenant from `:workspaceSlug` (or `x-workspace-id`)
 * and verifies that the authenticated user is a member of that workspace.
 *
 * Returning 404 (not 403) when non-members probe another tenant prevents
 * cross-tenant IDOR workspace enumeration.
 */
async function workspaceContext(req, _res, next) {
    try {
        if (!req.auth) {
            return next(errors_1.AppError.unauthorized());
        }
        const workspaceSlug = typeof req.params.workspaceSlug === "string"
            ? req.params.workspaceSlug
            : undefined;
        const headerWorkspaceId = req.headers["x-workspace-id"];
        const workspaceId = typeof headerWorkspaceId === "string" ? headerWorkspaceId : undefined;
        if (!workspaceSlug && !workspaceId) {
            return next(errors_1.AppError.badRequest("Workspace identifier is required"));
        }
        const membership = await prisma_1.prisma.workspaceMember.findFirst({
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
            return next(errors_1.AppError.notFound("Workspace not found or access denied", "WORKSPACE_NOT_FOUND"));
        }
        const subscription = membership.workspace.subscription;
        const plan = (subscription?.plan ?? "FREE");
        const status = (subscription?.status ?? "ACTIVE");
        req.workspace = {
            id: membership.workspace.id,
            slug: membership.workspace.slug,
            name: membership.workspace.name,
            role: membership.role,
            plan,
            subscriptionStatus: status,
            isReadOnly: (0, shared_1.isWorkspaceReadOnly)(status),
        };
        return next();
    }
    catch (err) {
        return next(err);
    }
}
//# sourceMappingURL=workspaceContext.js.map