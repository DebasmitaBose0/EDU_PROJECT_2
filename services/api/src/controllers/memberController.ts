import type { NextFunction, Request, Response } from "express";
import crypto from "crypto";
import { canManageRole, type InviteMemberInput, type Role, type UpdateMemberRoleInput } from "@saas/shared";
import { recordAuditLog } from "../lib/audit";
import { AppError } from "../lib/errors";
import { hashPassword } from "../lib/password";
import { prisma } from "../lib/prisma";
import { consumeQuotaAtomic, decrementQuota } from "../services/quotaService";

export async function listMembers(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const members = await prisma.workspaceMember.findMany({
      where: { workspaceId: req.workspace!.id },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ role: "asc" }, { joinedAt: "asc" }],
    });

    res.status(200).json({
      members: members.map((m) => ({
        id: m.id,
        userId: m.userId,
        name: m.user.name,
        email: m.user.email,
        role: m.role as Role,
        joinedAt: m.joinedAt.toISOString(),
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function inviteMember(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = req.body as InviteMemberInput;
    const ws = req.workspace!;

    if (!canManageRole(ws.role, input.role)) {
      return next(
        AppError.forbidden(
          `Your role (${ws.role}) cannot invite a member as ${input.role}.`,
          "ROLE_ESCALATION_DENIED"
        )
      );
    }

    const member = await prisma.$transaction(async (tx) => {
      // Atomically reserve a seat quota slot before creating membership
      await consumeQuotaAtomic({
        workspaceId: ws.id,
        plan: ws.plan,
        metric: "SEATS",
        amount: 1,
        tx,
      });

      let user = await tx.user.findUnique({
        where: { email: input.email },
        select: { id: true, name: true, email: true },
      });

      if (!user) {
        // Provision invited account with random password placeholder for capstone demo
        const tempPasswordHash = await hashPassword(crypto.randomBytes(16).toString("hex"));
        user = await tx.user.create({
          data: {
            email: input.email,
            name: input.name ?? input.email.split("@")[0],
            passwordHash: tempPasswordHash,
          },
          select: { id: true, name: true, email: true },
        });
      }

      const existingMembership = await tx.workspaceMember.findUnique({
        where: {
          workspaceId_userId: { workspaceId: ws.id, userId: user.id },
        },
      });
      if (existingMembership) {
        throw AppError.conflict("User is already a member of this workspace", "ALREADY_MEMBER");
      }

      const created = await tx.workspaceMember.create({
        data: {
          workspaceId: ws.id,
          userId: user.id,
          role: input.role,
        },
        include: { user: { select: { id: true, name: true, email: true } } },
      });

      await recordAuditLog(
        {
          workspaceId: ws.id,
          actorUserId: req.auth!.userId,
          action: "member.invited",
          targetType: "user",
          targetId: user.id,
          metadata: { email: user.email, role: input.role },
        },
        tx
      );

      return created;
    });

    res.status(201).json({
      member: {
        id: member.id,
        userId: member.userId,
        name: member.user.name,
        email: member.user.email,
        role: member.role as Role,
        joinedAt: member.joinedAt.toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateMemberRole(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const memberId = String(req.params.memberId);
    const { role: nextRole } = req.body as UpdateMemberRoleInput;
    const ws = req.workspace!;

    const updated = await prisma.$transaction(async (tx) => {
      const target = await tx.workspaceMember.findFirst({
        where: { id: memberId, workspaceId: ws.id },
        include: { user: { select: { id: true, name: true, email: true } } },
      });

      if (!target) {
        throw AppError.notFound("Workspace member not found");
      }

      if (!canManageRole(ws.role, target.role as Role) || !canManageRole(ws.role, nextRole)) {
        throw AppError.forbidden(
          `Your role (${ws.role}) cannot change ${target.role} to ${nextRole}.`,
          "ROLE_ESCALATION_DENIED"
        );
      }

      if (target.role === "OWNER" && nextRole !== "OWNER") {
        const ownerCount = await tx.workspaceMember.count({
          where: { workspaceId: ws.id, role: "OWNER" },
        });
        if (ownerCount <= 1) {
          throw AppError.badRequest(
            "Cannot demote the last OWNER of the workspace.",
            undefined,
            "LAST_OWNER"
          );
        }
      }

      const saved = await tx.workspaceMember.update({
        where: { id: target.id },
        data: { role: nextRole },
        include: { user: { select: { id: true, name: true, email: true } } },
      });

      await recordAuditLog(
        {
          workspaceId: ws.id,
          actorUserId: req.auth!.userId,
          action: "member.role_changed",
          targetType: "user",
          targetId: target.userId,
          metadata: { from: target.role, to: nextRole, email: target.user.email },
        },
        tx
      );

      return saved;
    });

    res.status(200).json({
      member: {
        id: updated.id,
        userId: updated.userId,
        name: updated.user.name,
        email: updated.user.email,
        role: updated.role as Role,
        joinedAt: updated.joinedAt.toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function removeMember(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const memberId = String(req.params.memberId);
    const ws = req.workspace!;

    await prisma.$transaction(async (tx) => {
      const target = await tx.workspaceMember.findFirst({
        where: { id: memberId, workspaceId: ws.id },
        include: { user: { select: { email: true } } },
      });

      if (!target) {
        throw AppError.notFound("Workspace member not found");
      }

      if (!canManageRole(ws.role, target.role as Role)) {
        throw AppError.forbidden(
          `Your role (${ws.role}) cannot remove a ${target.role}.`
        );
      }

      if (target.role === "OWNER") {
        const ownerCount = await tx.workspaceMember.count({
          where: { workspaceId: ws.id, role: "OWNER" },
        });
        if (ownerCount <= 1) {
          throw AppError.badRequest(
            "Cannot remove the last OWNER of the workspace.",
            undefined,
            "LAST_OWNER"
          );
        }
      }

      await tx.workspaceMember.delete({ where: { id: target.id } });
      await decrementQuota({ workspaceId: ws.id, metric: "SEATS", amount: 1, tx });

      await recordAuditLog(
        {
          workspaceId: ws.id,
          actorUserId: req.auth!.userId,
          action: "member.removed",
          targetType: "user",
          targetId: target.userId,
          metadata: { email: target.user.email, role: target.role },
        },
        tx
      );
    });

    res.status(200).json({ removed: true, memberId });
  } catch (err) {
    next(err);
  }
}
