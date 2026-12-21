import { Prisma, type UsageMetric } from "@prisma/client";
import { type Plan, type UsageMeterDTO } from "@saas/shared";
import { prisma } from "../lib/prisma";
export declare function getCurrentPeriodWindow(now?: Date): {
    periodStart: Date;
    periodEnd: Date;
};
/**
 * Ensures all 4 usage_records rows exist for the current billing period.
 */
export declare function ensurePeriodUsageRecords(workspaceId: string, plan: Plan, tx?: Prisma.TransactionClient | typeof prisma): Promise<void>;
/**
 * Atomically checks and increments a workspace's metered usage.
 * Uses a single conditional SQL UPDATE so concurrent requests cannot race past the quota.
 * Throws HTTP 429 with structured upgrade prompt details when the quota would be exceeded.
 */
export declare function consumeQuotaAtomic(params: {
    workspaceId: string;
    plan: Plan;
    metric: UsageMetric;
    amount: number;
    tx?: Prisma.TransactionClient;
}): Promise<{
    used: number;
    limit: number;
    remaining: number;
}>;
export declare function decrementQuota(params: {
    workspaceId: string;
    metric: UsageMetric;
    amount?: number;
    tx?: Prisma.TransactionClient;
}): Promise<void>;
export declare function getWorkspaceUsageMeters(workspaceId: string, plan: Plan): Promise<UsageMeterDTO[]>;
export declare function syncPlanLimitsOnUsageRecords(workspaceId: string, newPlan: Plan, tx?: Prisma.TransactionClient | typeof prisma): Promise<void>;
