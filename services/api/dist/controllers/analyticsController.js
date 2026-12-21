"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getInvoices = getInvoices;
exports.getAnalytics = getAnalytics;
exports.getAdminOverview = getAdminOverview;
const shared_1 = require("@saas/shared");
const prisma_1 = require("../lib/prisma");
const quotaService_1 = require("../services/quotaService");
async function getInvoices(req, res, next) {
    try {
        const invoices = await prisma_1.prisma.invoice.findMany({
            where: { workspaceId: req.workspace.id },
            orderBy: { createdAt: "desc" },
        });
        res.status(200).json({
            invoices: invoices.map((inv) => ({
                id: inv.id,
                invoiceNumber: inv.invoiceNumber,
                plan: inv.plan,
                amountCents: inv.amountCents,
                currency: inv.currency,
                status: inv.status,
                periodStart: inv.periodStart.toISOString(),
                periodEnd: inv.periodEnd.toISOString(),
                paidAt: inv.paidAt?.toISOString() ?? null,
                hostedUrl: inv.hostedUrl,
                createdAt: inv.createdAt.toISOString(),
            })),
        });
    }
    catch (err) {
        next(err);
    }
}
async function getAnalytics(req, res, next) {
    try {
        const ws = req.workspace;
        const [usage, projectsCount, membersCount, pendingInvites, paidInvoices, auditLogs] = await Promise.all([
            (0, quotaService_1.getWorkspaceUsageMeters)(ws.id, ws.plan),
            prisma_1.prisma.project.count({ where: { workspaceId: ws.id } }),
            prisma_1.prisma.workspaceMember.count({ where: { workspaceId: ws.id } }),
            prisma_1.prisma.invitation.count({ where: { workspaceId: ws.id, status: "PENDING" } }),
            prisma_1.prisma.invoice.count({ where: { workspaceId: ws.id, status: "PAID" } }),
            prisma_1.prisma.auditLog.findMany({
                where: { workspaceId: ws.id },
                select: { action: true, createdAt: true },
                orderBy: { createdAt: "desc" },
                take: 200,
            }),
        ]);
        const aiUsed = usage.find((u) => u.metric === "AI_REQUESTS")?.used ?? 0;
        const apiUsed = usage.find((u) => u.metric === "API_CALLS")?.used ?? 0;
        // Build deterministic 7-day trend anchored to current metered usage
        const weights = [0.09, 0.12, 0.15, 0.11, 0.18, 0.16, 0.19];
        const today = new Date();
        const series = weights.map((w, idx) => {
            const d = new Date(today);
            d.setUTCDate(today.getUTCDate() - (6 - idx));
            const dayKey = d.toISOString().slice(0, 10);
            const actionCount = auditLogs.filter((l) => l.createdAt.toISOString().slice(0, 10) === dayKey).length;
            return {
                date: dayKey,
                aiRequests: Math.round(aiUsed * w),
                apiCalls: Math.round(apiUsed * w),
                activeActions: actionCount,
            };
        });
        // Action breakdown
        const actionMap = new Map();
        for (const log of auditLogs) {
            actionMap.set(log.action, (actionMap.get(log.action) ?? 0) + 1);
        }
        const auditBreakdown = Array.from(actionMap.entries())
            .map(([action, count]) => ({ action, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 8);
        const featureFlags = shared_1.FEATURE_FLAGS.map((key) => ({
            key,
            label: shared_1.FEATURE_FLAG_META[key].label,
            description: shared_1.FEATURE_FLAG_META[key].description,
            minPlan: shared_1.FEATURE_FLAG_META[key].minPlan,
            enabled: (0, shared_1.hasFeature)(ws.plan, key),
        }));
        res.status(200).json({
            workspaceSlug: ws.slug,
            plan: ws.plan,
            rateLimitPerMinute: shared_1.TIER_RATE_LIMITS[ws.plan].requestsPerMinute,
            usage,
            series,
            featureFlags,
            auditBreakdown,
            totals: {
                projects: projectsCount,
                members: membersCount,
                pendingInvites,
                invoicesPaid: paidInvoices,
            },
        });
    }
    catch (err) {
        next(err);
    }
}
async function getAdminOverview(_req, res, next) {
    try {
        const [users, workspaces, usageAgg, invoiceAgg, recentWebhooks] = await Promise.all([
            prisma_1.prisma.user.count(),
            prisma_1.prisma.workspace.findMany({
                include: {
                    subscription: true,
                    _count: { select: { members: true, projects: true } },
                },
                orderBy: { createdAt: "desc" },
            }),
            prisma_1.prisma.usageRecord.groupBy({
                by: ["metric"],
                _sum: { used: true },
            }),
            prisma_1.prisma.invoice.aggregate({
                where: { status: "PAID" },
                _sum: { amountCents: true },
            }),
            prisma_1.prisma.billingWebhookEvent.findMany({
                orderBy: { processedAt: "desc" },
                take: 10,
                select: { id: true, eventId: true, eventType: true, processedAt: true },
            }),
        ]);
        const planCounts = { FREE: 0, PRO: 0, TEAM: 0 };
        let activeSubscriptions = 0;
        let pastDueSubscriptions = 0;
        let estimatedMrrUsd = 0;
        for (const ws of workspaces) {
            const plan = (ws.subscription?.plan ?? "FREE");
            const status = (ws.subscription?.status ?? "ACTIVE");
            planCounts[plan] = (planCounts[plan] ?? 0) + 1;
            if (status === "ACTIVE" || status === "TRIALING") {
                activeSubscriptions += 1;
                if (status === "ACTIVE") {
                    estimatedMrrUsd += shared_1.PLAN_LIMITS[plan].priceMonthlyUsd;
                }
            }
            else if (status === "PAST_DUE") {
                pastDueSubscriptions += 1;
            }
        }
        const totalAiRequests = usageAgg.find((u) => u.metric === "AI_REQUESTS")?._sum.used ?? 0;
        const totalApiCalls = usageAgg.find((u) => u.metric === "API_CALLS")?._sum.used ?? 0;
        res.status(200).json({
            totals: {
                users,
                workspaces: workspaces.length,
                activeSubscriptions,
                pastDueSubscriptions,
                estimatedMrrUsd,
                totalAiRequests,
                totalApiCalls,
                totalInvoicesRevenueCents: invoiceAgg._sum.amountCents ?? 0,
            },
            planDistribution: ["FREE", "PRO", "TEAM"].map((plan) => ({
                plan,
                count: planCounts[plan],
            })),
            workspaces: workspaces.map((ws) => ({
                id: ws.id,
                name: ws.name,
                slug: ws.slug,
                plan: (ws.subscription?.plan ?? "FREE"),
                status: (ws.subscription?.status ?? "ACTIVE"),
                memberCount: ws._count.members,
                projectCount: ws._count.projects,
                createdAt: ws.createdAt.toISOString(),
            })),
            recentWebhooks: recentWebhooks.map((wh) => ({
                id: wh.id,
                eventId: wh.eventId,
                eventType: wh.eventType,
                processedAt: wh.processedAt.toISOString(),
            })),
        });
    }
    catch (err) {
        next(err);
    }
}
//# sourceMappingURL=analyticsController.js.map