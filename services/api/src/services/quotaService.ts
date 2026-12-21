import { Prisma, type UsageMetric } from "@prisma/client";
import { PLAN_LIMITS, type Plan, type UsageMeterDTO } from "@saas/shared";
import { AppError } from "../lib/errors";
import { prisma } from "../lib/prisma";

const METRIC_LABELS: Record<UsageMetric, string> = {
  AI_REQUESTS: "AI Requests",
  API_CALLS: "API Calls",
  PROJECTS: "Projects",
  SEATS: "Seats",
};

export function getCurrentPeriodWindow(now = new Date()): {
  periodStart: Date;
  periodEnd: Date;
} {
  const periodStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0)
  );
  const periodEnd = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0)
  );
  return { periodStart, periodEnd };
}

/**
 * Ensures all 4 usage_records rows exist for the current billing period.
 */
export async function ensurePeriodUsageRecords(
  workspaceId: string,
  plan: Plan,
  tx: Prisma.TransactionClient | typeof prisma = prisma
): Promise<void> {
  const { periodStart, periodEnd } = getCurrentPeriodWindow();
  const limits = PLAN_LIMITS[plan].limits;

  for (const metric of Object.keys(limits) as UsageMetric[]) {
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
export async function consumeQuotaAtomic(params: {
  workspaceId: string;
  plan: Plan;
  metric: UsageMetric;
  amount: number;
  tx?: Prisma.TransactionClient;
}): Promise<{ used: number; limit: number; remaining: number }> {
  const { workspaceId, plan, metric, amount } = params;
  if (amount <= 0) {
    throw AppError.badRequest("Quota amount must be positive");
  }

  const { periodStart, periodEnd } = getCurrentPeriodWindow();
  const limit = PLAN_LIMITS[plan].limits[metric];

  const run = async (client: Prisma.TransactionClient) => {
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
    const updatedRows = await client.$queryRaw<
      Array<{ used: number; limit: number }>
    >(Prisma.sql`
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

      throw AppError.tooManyRequests(
        `${METRIC_LABELS[metric]} quota exceeded (${used}/${effectiveLimit}).${
          nextPlan ? ` Upgrade to ${nextPlan} to increase your limit.` : ""
        }`,
        {
          metric,
          used,
          limit: effectiveLimit,
          requested: amount,
          currentPlan: plan,
          recommendedPlan: nextPlan,
        },
        "QUOTA_EXCEEDED"
      );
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
  return prisma.$transaction((tx) => run(tx));
}

export async function decrementQuota(params: {
  workspaceId: string;
  metric: UsageMetric;
  amount?: number;
  tx?: Prisma.TransactionClient;
}): Promise<void> {
  const { workspaceId, metric, amount = 1 } = params;
  const { periodStart } = getCurrentPeriodWindow();
  const client = params.tx ?? prisma;

  await client.$executeRaw(Prisma.sql`
    UPDATE "usage_records"
    SET "used" = GREATEST(0, "used" - ${amount}), "updated_at" = NOW()
    WHERE "workspace_id" = ${workspaceId}
      AND "metric" = CAST(${metric} AS "UsageMetric")
      AND "period_start" = ${periodStart}
  `);
}

export async function getWorkspaceUsageMeters(
  workspaceId: string,
  plan: Plan
): Promise<UsageMeterDTO[]> {
  await ensurePeriodUsageRecords(workspaceId, plan);
  const { periodStart } = getCurrentPeriodWindow();

  const records = await prisma.usageRecord.findMany({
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

export async function syncPlanLimitsOnUsageRecords(
  workspaceId: string,
  newPlan: Plan,
  tx: Prisma.TransactionClient | typeof prisma = prisma
): Promise<void> {
  await ensurePeriodUsageRecords(workspaceId, newPlan, tx);
}
