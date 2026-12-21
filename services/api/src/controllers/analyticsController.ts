import type { NextFunction, Request, Response } from "express";
import {
  FEATURE_FLAGS,
  FEATURE_FLAG_META,
  PLAN_LIMITS,
  TIER_RATE_LIMITS,
  hasFeature,
  type Plan,
  type SubscriptionStatus,
} from "@saas/shared";
import { prisma } from "../lib/prisma";
import { getWorkspaceUsageMeters } from "../services/quotaService";

export async function getInvoices(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const invoices = await prisma.invoice.findMany({
      where: { workspaceId: req.workspace!.id },
      orderBy: { createdAt: "desc" },
    });

    res.status(200).json({
      invoices: invoices.map((inv) => ({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        plan: inv.plan as Plan,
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
  } catch (err) {
    next(err);
  }
}

export async function getAnalytics(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const ws = req.workspace!;

    const [usage, projectsCount, membersCount, pendingInvites, paidInvoices, auditLogs] =
      await Promise.all([
        getWorkspaceUsageMeters(ws.id, ws.plan),
        prisma.project.count({ where: { workspaceId: ws.id } }),
        prisma.workspaceMember.count({ where: { workspaceId: ws.id } }),
        prisma.invitation.count({ where: { workspaceId: ws.id, status: "PENDING" } }),
        prisma.invoice.count({ where: { workspaceId: ws.id, status: "PAID" } }),
        prisma.auditLog.findMany({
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
      const actionCount = auditLogs.filter(
        (l) => l.createdAt.toISOString().slice(0, 10) === dayKey
      ).length;
      return {
        date: dayKey,
        aiRequests: Math.round(aiUsed * w),
        apiCalls: Math.round(apiUsed * w),
        activeActions: actionCount,
      };
    });

    // Action breakdown
    const actionMap = new Map<string, number>();
    for (const log of auditLogs) {
      actionMap.set(log.action, (actionMap.get(log.action) ?? 0) + 1);
    }
    const auditBreakdown = Array.from(actionMap.entries())
      .map(([action, count]) => ({ action, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const featureFlags = FEATURE_FLAGS.map((key) => ({
      key,
      label: FEATURE_FLAG_META[key].label,
      description: FEATURE_FLAG_META[key].description,
      minPlan: FEATURE_FLAG_META[key].minPlan,
      enabled: hasFeature(ws.plan, key),
    }));

    res.status(200).json({
      workspaceSlug: ws.slug,
      plan: ws.plan,
      rateLimitPerMinute: TIER_RATE_LIMITS[ws.plan].requestsPerMinute,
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
  } catch (err) {
    next(err);
  }
}

export async function getAdminOverview(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [users, workspaces, usageAgg, invoiceAgg, recentWebhooks] =
      await Promise.all([
        prisma.user.count(),
        prisma.workspace.findMany({
          include: {
            subscription: true,
            _count: { select: { members: true, projects: true } },
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.usageRecord.groupBy({
          by: ["metric"],
          _sum: { used: true },
        }),
        prisma.invoice.aggregate({
          where: { status: "PAID" },
          _sum: { amountCents: true },
        }),
        prisma.billingWebhookEvent.findMany({
          orderBy: { processedAt: "desc" },
          take: 10,
          select: { id: true, eventId: true, eventType: true, processedAt: true },
        }),
      ]);

    const planCounts: Record<Plan, number> = { FREE: 0, PRO: 0, TEAM: 0 };
    let activeSubscriptions = 0;
    let pastDueSubscriptions = 0;
    let estimatedMrrUsd = 0;

    for (const ws of workspaces) {
      const plan = (ws.subscription?.plan ?? "FREE") as Plan;
      const status = (ws.subscription?.status ?? "ACTIVE") as SubscriptionStatus;
      planCounts[plan] = (planCounts[plan] ?? 0) + 1;
      if (status === "ACTIVE" || status === "TRIALING") {
        activeSubscriptions += 1;
        if (status === "ACTIVE") {
          estimatedMrrUsd += PLAN_LIMITS[plan].priceMonthlyUsd;
        }
      } else if (status === "PAST_DUE") {
        pastDueSubscriptions += 1;
      }
    }

    const totalAiRequests =
      usageAgg.find((u) => u.metric === "AI_REQUESTS")?._sum.used ?? 0;
    const totalApiCalls =
      usageAgg.find((u) => u.metric === "API_CALLS")?._sum.used ?? 0;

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
      planDistribution: (["FREE", "PRO", "TEAM"] as Plan[]).map((plan) => ({
        plan,
        count: planCounts[plan],
      })),
      workspaces: workspaces.map((ws) => ({
        id: ws.id,
        name: ws.name,
        slug: ws.slug,
        plan: (ws.subscription?.plan ?? "FREE") as Plan,
        status: (ws.subscription?.status ?? "ACTIVE") as SubscriptionStatus,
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
  } catch (err) {
    next(err);
  }
}
