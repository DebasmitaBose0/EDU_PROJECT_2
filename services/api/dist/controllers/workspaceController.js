"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listWorkspaces = listWorkspaces;
exports.createWorkspace = createWorkspace;
exports.getDashboard = getDashboard;
exports.updateWorkspace = updateWorkspace;
exports.deleteWorkspace = deleteWorkspace;
const shared_1 = require("@saas/shared");
const audit_1 = require("../lib/audit");
const errors_1 = require("../lib/errors");
const prisma_1 = require("../lib/prisma");
const authService_1 = require("../services/authService");
const quotaService_1 = require("../services/quotaService");
async function listWorkspaces(req, res, next) {
    try {
        const workspaces = await (0, authService_1.getUserWorkspaces)(req.auth.userId);
        res.status(200).json({ workspaces });
    }
    catch (err) {
        next(err);
    }
}
async function createWorkspace(req, res, next) {
    try {
        const input = req.body;
        const baseSlug = input.slug ? (0, audit_1.slugify)(input.slug) : (0, audit_1.slugify)(input.name) || "workspace";
        const existing = await prisma_1.prisma.workspace.findUnique({
            where: { slug: baseSlug },
            select: { id: true },
        });
        if (existing) {
            return next(errors_1.AppError.conflict("That workspace slug is already taken", "SLUG_TAKEN"));
        }
        const { periodStart, periodEnd } = (0, quotaService_1.getCurrentPeriodWindow)();
        const workspace = await prisma_1.prisma.$transaction(async (tx) => {
            const ws = await tx.workspace.create({
                data: {
                    name: input.name,
                    slug: baseSlug,
                },
            });
            await tx.workspaceMember.create({
                data: {
                    workspaceId: ws.id,
                    userId: req.auth.userId,
                    role: "OWNER",
                },
            });
            await tx.subscription.create({
                data: {
                    workspaceId: ws.id,
                    plan: "FREE",
                    status: "TRIALING",
                    currentPeriodStart: periodStart,
                    currentPeriodEnd: periodEnd,
                },
            });
            await (0, quotaService_1.ensurePeriodUsageRecords)(ws.id, "FREE", tx);
            await tx.usageRecord.update({
                where: {
                    workspaceId_metric_periodStart: {
                        workspaceId: ws.id,
                        metric: "SEATS",
                        periodStart,
                    },
                },
                data: { used: 1 },
            });
            await (0, audit_1.recordAuditLog)({
                workspaceId: ws.id,
                actorUserId: req.auth.userId,
                action: "workspace.created",
                targetType: "workspace",
                targetId: ws.id,
                metadata: { slug: ws.slug },
            }, tx);
            return ws;
        });
        res.status(201).json({
            workspace: {
                id: workspace.id,
                name: workspace.name,
                slug: workspace.slug,
                role: "OWNER",
                plan: "FREE",
                subscriptionStatus: "TRIALING",
                memberCount: 1,
                projectCount: 0,
                createdAt: workspace.createdAt.toISOString(),
            },
        });
    }
    catch (err) {
        next(err);
    }
}
async function getDashboard(req, res, next) {
    try {
        const ws = req.workspace;
        const [workspaceRecord, projects, auditLogs, usage] = await Promise.all([
            prisma_1.prisma.workspace.findUniqueOrThrow({
                where: { id: ws.id },
                include: {
                    subscription: true,
                    _count: { select: { members: true, projects: true } },
                },
            }),
            prisma_1.prisma.project.findMany({
                where: { workspaceId: ws.id },
                include: { createdBy: { select: { id: true, name: true } } },
                orderBy: { createdAt: "desc" },
                take: 10,
            }),
            prisma_1.prisma.auditLog.findMany({
                where: { workspaceId: ws.id },
                include: { actor: { select: { name: true, email: true } } },
                orderBy: { createdAt: "desc" },
                take: 12,
            }),
            (0, quotaService_1.getWorkspaceUsageMeters)(ws.id, ws.plan),
        ]);
        const sub = workspaceRecord.subscription;
        const plan = (sub?.plan ?? "FREE");
        const status = (sub?.status ?? "ACTIVE");
        res.status(200).json({
            workspace: {
                id: workspaceRecord.id,
                name: workspaceRecord.name,
                slug: workspaceRecord.slug,
                role: ws.role,
                plan,
                subscriptionStatus: status,
                memberCount: workspaceRecord._count.members,
                projectCount: workspaceRecord._count.projects,
                createdAt: workspaceRecord.createdAt.toISOString(),
            },
            billing: {
                workspaceId: workspaceRecord.id,
                plan,
                status,
                currentPeriodStart: (sub?.currentPeriodStart ?? new Date()).toISOString(),
                currentPeriodEnd: (sub?.currentPeriodEnd ?? new Date()).toISOString(),
                gracePeriodEndsAt: sub?.gracePeriodEndsAt?.toISOString() ?? null,
                isReadOnly: (0, shared_1.isWorkspaceReadOnly)(status),
                priceMonthlyUsd: shared_1.PLAN_LIMITS[plan].priceMonthlyUsd,
                stripeCustomerId: sub?.stripeCustomerId ?? null,
                stripeSubscriptionId: sub?.stripeSubscriptionId ?? null,
            },
            usage,
            projects: projects.map((p) => ({
                id: p.id,
                name: p.name,
                description: p.description,
                createdById: p.createdById,
                createdByName: p.createdBy.name,
                createdAt: p.createdAt.toISOString(),
            })),
            recentAuditLogs: auditLogs.map((log) => ({
                id: log.id,
                action: log.action,
                actorName: log.actor.name,
                actorEmail: log.actor.email,
                targetType: log.targetType,
                targetId: log.targetId,
                metadata: log.metadata ?? null,
                createdAt: log.createdAt.toISOString(),
            })),
        });
    }
    catch (err) {
        next(err);
    }
}
async function updateWorkspace(req, res, next) {
    try {
        const { name } = req.body;
        const ws = req.workspace;
        const updated = await prisma_1.prisma.$transaction(async (tx) => {
            const record = await tx.workspace.update({
                where: { id: ws.id },
                data: { name },
            });
            await (0, audit_1.recordAuditLog)({
                workspaceId: ws.id,
                actorUserId: req.auth.userId,
                action: "workspace.updated",
                targetType: "workspace",
                targetId: ws.id,
                metadata: { name },
            }, tx);
            return record;
        });
        res.status(200).json({ workspace: updated });
    }
    catch (err) {
        next(err);
    }
}
async function deleteWorkspace(req, res, next) {
    try {
        const ws = req.workspace;
        await prisma_1.prisma.workspace.delete({ where: { id: ws.id } });
        res.status(200).json({ deleted: true, slug: ws.slug });
    }
    catch (err) {
        next(err);
    }
}
//# sourceMappingURL=workspaceController.js.map