"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCurrentPeriodWindow = getCurrentPeriodWindow;
exports.ensurePeriodUsageRecords = ensurePeriodUsageRecords;
exports.consumeQuotaAtomic = consumeQuotaAtomic;
exports.decrementQuota = decrementQuota;
exports.getWorkspaceUsageMeters = getWorkspaceUsageMeters;
exports.syncPlanLimitsOnUsageRecords = syncPlanLimitsOnUsageRecords;
const client_1 = require("@prisma/client");
const shared_1 = require("@saas/shared");
const errors_1 = require("../lib/errors");
const prisma_1 = require("../lib/prisma");
const METRIC_LABELS = {
    AI_REQUESTS: "AI Requests",
    API_CALLS: "API Calls",
    PROJECTS: "Projects",
    SEATS: "Seats",
};
function getCurrentPeriodWindow(now = new Date()) {
    const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0));
    const periodEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0));
    return { periodStart, periodEnd };
}
/**
 * Ensures all 4 usage_records rows exist for the current billing period.
 */
async function ensurePeriodUsageRecords(workspaceId, plan, tx = prisma_1.prisma) {
    const { periodStart, periodEnd } = getCurrentPeriodWindow();
    const limits = shared_1.PLAN_LIMITS[plan].limits;
    for (const metric of Object.keys(limits)) {
        await tx.usageRecord.upsert({
            where: {
                workspaceId_metric_periodStart: {
                    workspaceId,
                    metric,
                    periodStart,
                },
            },
            update: {
                limit: limits[metric],
            },
            create: {
                workspaceId,
                metric,
                periodStart,
                periodEnd,
                used: 0,
                limit: limits[metric],
            },
        });
    }
}
/**
 * Atomically checks and increments a workspace's metered usage.
 * Uses a single conditional SQL UPDATE so concurrent requests cannot race past the quota.
 * Throws HTTP 429 with structured upgrade prompt details when the quota would be exceeded.
 */
async function consumeQuotaAtomic(params) {
    const { workspaceId, plan, metric, amount } = params;
    if (amount <= 0) {
        throw errors_1.AppError.badRequest("Quota amount must be positive");
    }
    const { periodStart, periodEnd } = getCurrentPeriodWindow();
    const limit = shared_1.PLAN_LIMITS[plan].limits[metric];
    const run = async (client) => {
        // Ensure the period row exists before running the conditional update
        await client.usageRecord.upsert({
            where: {
                workspaceId_metric_periodStart: { workspaceId, metric, periodStart },
            },
            update: { limit },
            create: {
                workspaceId,
                metric,
                periodStart,
                periodEnd,
                used: 0,
                limit,
            },
        });
        // Atomic conditional increment: succeeds only if used + amount <= limit
        const updatedRows = await client.$queryRaw(client_1.Prisma.sql `
      UPDATE "usage_records"
      SET "used" = "used" + ${amount}, "updated_at" = NOW()
      WHERE "workspace_id" = ${workspaceId}
        AND "metric" = CAST(${metric} AS "UsageMetric")
        AND "period_start" = ${periodStart}
        AND ("used" + ${amount}) <= "limit"
      RETURNING "used", "limit"
    `);
        if (updatedRows.length === 0) {
            const current = await client.usageRecord.findUnique({
                where: {
                    workspaceId_metric_periodStart: { workspaceId, metric, periodStart },
                },
                select: { used: true, limit: true },
            });
            const used = current?.used ?? 0;
            const effectiveLimit = current?.limit ?? limit;
            const nextPlan = plan === "FREE" ? "PRO" : plan === "PRO" ? "TEAM" : null;
            throw errors_1.AppError.tooManyRequests(`${METRIC_LABELS[metric]} quota exceeded (${used}/${effectiveLimit}).${nextPlan ? ` Upgrade to ${nextPlan} to increase your limit.` : ""}`, {
                metric,
                used,
                limit: effectiveLimit,
                requested: amount,
                currentPlan: plan,
                recommendedPlan: nextPlan,
            }, "QUOTA_EXCEEDED");
        }
        const row = updatedRows[0];
        return {
            used: row.used,
            limit: row.limit,
            remaining: Math.max(0, row.limit - row.used),
        };
    };
    if (params.tx) {
        return run(params.tx);
    }
    return prisma_1.prisma.$transaction((tx) => run(tx));
}
async function decrementQuota(params) {
    const { workspaceId, metric, amount = 1 } = params;
    const { periodStart } = getCurrentPeriodWindow();
    const client = params.tx ?? prisma_1.prisma;
    await client.$executeRaw(client_1.Prisma.sql `
    UPDATE "usage_records"
    SET "used" = GREATEST(0, "used" - ${amount}), "updated_at" = NOW()
    WHERE "workspace_id" = ${workspaceId}
      AND "metric" = CAST(${metric} AS "UsageMetric")
      AND "period_start" = ${periodStart}
  `);
}
async function getWorkspaceUsageMeters(workspaceId, plan) {
    await ensurePeriodUsageRecords(workspaceId, plan);
    const { periodStart } = getCurrentPeriodWindow();
    const records = await prisma_1.prisma.usageRecord.findMany({
        where: { workspaceId, periodStart },
        orderBy: { metric: "asc" },
    });
    return records.map((r) => {
        const remaining = Math.max(0, r.limit - r.used);
        const percentage = r.limit > 0 ? Math.min(100, Math.round((r.used / r.limit) * 100)) : 0;
        return {
            metric: r.metric,
            label: METRIC_LABELS[r.metric],
            used: r.used,
            limit: r.limit,
            remaining,
            percentage,
            periodStart: r.periodStart.toISOString(),
            periodEnd: r.periodEnd.toISOString(),
        };
    });
}
async function syncPlanLimitsOnUsageRecords(workspaceId, newPlan, tx = prisma_1.prisma) {
    await ensurePeriodUsageRecords(workspaceId, newPlan, tx);
}
//# sourceMappingURL=quotaService.js.map