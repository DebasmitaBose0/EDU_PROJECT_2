import type { NextFunction, Request, Response } from "express";
import type { AiRequestInput, CreateProjectInput } from "@saas/shared";
import { recordAuditLog } from "../lib/audit";
import { prisma } from "../lib/prisma";
import {
  consumeQuotaAtomic,
  decrementQuota,
  getWorkspaceUsageMeters,
} from "../services/quotaService";
import { AppError } from "../lib/errors";

export async function getUsage(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const usage = await getWorkspaceUsageMeters(req.workspace!.id, req.workspace!.plan);
    res.status(200).json({ usage });
  } catch (err) {
    next(err);
  }
}

export async function runAiRequest(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const ws = req.workspace!;
    const input = req.body as AiRequestInput;

    const result = await prisma.$transaction(async (tx) => {
      // Atomic quota check + increment before executing expensive AI work
      const aiQuota = await consumeQuotaAtomic({
        workspaceId: ws.id,
        plan: ws.plan,
        metric: "AI_REQUESTS",
        amount: input.units,
        tx,
      });

      const apiQuota = await consumeQuotaAtomic({
        workspaceId: ws.id,
        plan: ws.plan,
        metric: "API_CALLS",
        amount: 1,
        tx,
      });

      await recordAuditLog(
        {
          workspaceId: ws.id,
          actorUserId: req.auth!.userId,
          action: "usage.ai_request_executed",
          targetType: "usage",
          metadata: { units: input.units, remainingAi: aiQuota.remaining },
        },
        tx
      );

      return { aiQuota, apiQuota };
    });

    res.status(200).json({
      output: `[Simulated AI response for "${input.prompt.slice(0, 60)}"] Processed ${input.units} unit(s) for workspace ${ws.slug}.`,
      quota: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function createProject(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const ws = req.workspace!;
    const input = req.body as CreateProjectInput;

    const project = await prisma.$transaction(async (tx) => {
      await consumeQuotaAtomic({
        workspaceId: ws.id,
        plan: ws.plan,
        metric: "PROJECTS",
        amount: 1,
        tx,
      });

      const created = await tx.project.create({
        data: {
          workspaceId: ws.id,
          name: input.name,
          description: input.description ?? null,
          createdById: req.auth!.userId,
        },
        include: { createdBy: { select: { name: true } } },
      });

      await recordAuditLog(
        {
          workspaceId: ws.id,
          actorUserId: req.auth!.userId,
          action: "project.created",
          targetType: "project",
          targetId: created.id,
          metadata: { name: created.name },
        },
        tx
      );

      return created;
    });

    res.status(201).json({
      project: {
        id: project.id,
        name: project.name,
        description: project.description,
        createdById: project.createdById,
        createdByName: project.createdBy.name,
        createdAt: project.createdAt.toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteProject(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const ws = req.workspace!;
    const projectId = String(req.params.projectId);

    await prisma.$transaction(async (tx) => {
      const existing = await tx.project.findFirst({
        where: { id: projectId, workspaceId: ws.id },
        select: { id: true, name: true },
      });

      if (!existing) {
        throw AppError.notFound("Project not found in this workspace");
      }

      await tx.project.delete({ where: { id: existing.id } });
      await decrementQuota({ workspaceId: ws.id, metric: "PROJECTS", amount: 1, tx });

      await recordAuditLog(
        {
          workspaceId: ws.id,
          actorUserId: req.auth!.userId,
          action: "project.deleted",
          targetType: "project",
          targetId: existing.id,
          metadata: { name: existing.name },
        },
        tx
      );
    });

    res.status(200).json({ deleted: true, projectId });
  } catch (err) {
    next(err);
  }
}
