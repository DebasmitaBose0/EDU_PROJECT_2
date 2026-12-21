import type { NextFunction, Request, Response } from "express";
import { PLAN_LIMITS, isWorkspaceReadOnly, type CreateWorkspaceInput, type Plan, type SubscriptionStatus } from "@saas/shared";
import { recordAuditLog, slugify } from "../lib/audit";
import { AppError } from "../lib/errors";
import { prisma } from "../lib/prisma";
import { getUserWorkspaces } from "../services/authService";
import {
  ensurePeriodUsageRecords,
  getCurrentPeriodWindow,
  getWorkspaceUsageMeters,
} from "../services/quotaService";

export async function listWorkspaces(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const workspaces = await getUserWorkspaces(req.auth!.userId);
    res.status(200).json({ workspaces });
  } catch (err) {
    next(err);
  }
}

export async function createWorkspace(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = req.body as CreateWorkspaceInput;
    const baseSlug = input.slug ? slugify(input.slug) : slugify(input.name) || "workspace";

    const existing = await prisma.workspace.findUnique({
      where: { slug: baseSlug },
      select: { id: true },
    });
    if (existing) {
      return next(AppError.conflict("That workspace slug is already taken", "SLUG_TAKEN"));
    }

    const { periodStart, periodEnd } = getCurrentPeriodWindow();

    const workspace = await prisma.$transaction(async (tx) => {
      const ws = await tx.workspace.create({
        data: {
          name: input.name,
          slug: baseSlug,
        },
      });

      await tx.workspaceMember.create({
        data: {
          workspaceId: ws.id,
          userId: req.auth!.userId,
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

      await ensurePeriodUsageRecords(ws.id, "FREE", tx);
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

      await recordAuditLog(
        {
          workspaceId: ws.id,
          actorUserId: req.auth!.userId,
          action: "workspace.created",
          targetType: "workspace",
          targetId: ws.id,
          metadata: { slug: ws.slug },
        },
        tx
      );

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
  } catch (err) {
    next(err);
  }
}

export async function getDashboard(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const ws = req.workspace!;

    const [workspaceRecord, projects, auditLogs, usage] = await Promise.all([
      prisma.workspace.findUniqueOrThrow({
        where: { id: ws.id },
        include: {
          subscription: true,
          _count: { select: { members: true, projects: true } },
        },
      }),
      prisma.project.findMany({
        where: { workspaceId: ws.id },
        include: { createdBy: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.auditLog.findMany({
        where: { workspaceId: ws.id },
        include: { actor: { select: { name: true, email: true } } },
        orderBy: { createdAt: "desc" },
        take: 12,
      }),
      getWorkspaceUsageMeters(ws.id, ws.plan),
    ]);

    const sub = workspaceRecord.subscription;
    const plan = (sub?.plan ?? "FREE") as Plan;
    const status = (sub?.status ?? "ACTIVE") as SubscriptionStatus;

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
        isReadOnly: isWorkspaceReadOnly(status),
        priceMonthlyUsd: PLAN_LIMITS[plan].priceMonthlyUsd,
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
        metadata: (log.metadata as Record<string, unknown> | null) ?? null,
        createdAt: log.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateWorkspace(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { name } = req.body as { name: string };
    const ws = req.workspace!;

    const updated = await prisma.$transaction(async (tx) => {
      const record = await tx.workspace.update({
        where: { id: ws.id },
        data: { name },
      });

      await recordAuditLog(
        {
          workspaceId: ws.id,
          actorUserId: req.auth!.userId,
          action: "workspace.updated",
          targetType: "workspace",
          targetId: ws.id,
          metadata: { name },
        },
        tx
      );

      return record;
    });

    res.status(200).json({ workspace: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteWorkspace(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const ws = req.workspace!;
    await prisma.workspace.delete({ where: { id: ws.id } });
    res.status(200).json({ deleted: true, slug: ws.slug });
  } catch (err) {
    next(err);
  }
}
