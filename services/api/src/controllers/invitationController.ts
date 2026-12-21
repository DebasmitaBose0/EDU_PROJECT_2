import crypto from "crypto";
import type { NextFunction, Request, Response } from "express";
import { canManageRole, type Role } from "@saas/shared";
import { recordAuditLog } from "../lib/audit";
import { AppError } from "../lib/errors";
import { hashPassword } from "../lib/password";
import { prisma } from "../lib/prisma";
import { sendWorkspaceInviteEmail } from "../services/emailService";
import { consumeQuotaAtomic } from "../services/quotaService";

export async function listInvitations(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const invitations = await prisma.invitation.findMany({
      where: { workspaceId: req.workspace!.id },
      include: { invitedBy: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });

    res.status(200).json({
      invitations: invitations.map((inv) => ({
        id: inv.id,
        email: inv.email,
        role: inv.role as Role,
        token: inv.token,
        status: inv.status,
        invitedByName: inv.invitedBy.name,
        expiresAt: inv.expiresAt.toISOString(),
        createdAt: inv.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function createInvitation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, role } = req.body as { email: string; role: Role };
    const ws = req.workspace!;

    if (!canManageRole(ws.role, role)) {
      return next(
        AppError.forbidden(
          `Your role (${ws.role}) cannot invite a member as ${role}.`,
          "ROLE_ESCALATION_DENIED"
        )
      );
    }

    const token = crypto.randomBytes(24).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invitation = await prisma.$transaction(async (tx) => {
      const existingMember = await tx.workspaceMember.findFirst({
        where: { workspaceId: ws.id, user: { email } },
      });
      if (existingMember) {
        throw AppError.conflict("User is already a member of this workspace", "ALREADY_MEMBER");
      }

      const inv = await tx.invitation.create({
        data: {
          workspaceId: ws.id,
          email,
          role,
          token,
          status: "PENDING",
          invitedById: req.auth!.userId,
          expiresAt,
        },
        include: { invitedBy: { select: { name: true } } },
      });

      await recordAuditLog(
        {
          workspaceId: ws.id,
          actorUserId: req.auth!.userId,
          action: "invitation.created",
          targetType: "invitation",
          targetId: inv.id,
          metadata: { email, role },
        },
        tx
      );

      return inv;
    });

    const emailResult = await sendWorkspaceInviteEmail({
      to: email,
      workspaceName: ws.name,
      inviterName: req.auth!.name,
      role,
      token,
    });

    res.status(201).json({
      invitation: {
        id: invitation.id,
        email: invitation.email,
        role: invitation.role as Role,
        token: invitation.token,
        status: invitation.status,
        invitedByName: invitation.invitedBy.name,
        expiresAt: invitation.expiresAt.toISOString(),
        createdAt: invitation.createdAt.toISOString(),
      },
      email: emailResult,
    });
  } catch (err) {
    next(err);
  }
}

export async function revokeInvitation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const invitationId = String(req.params.invitationId);
    const ws = req.workspace!;

    const inv = await prisma.invitation.findFirst({
      where: { id: invitationId, workspaceId: ws.id },
    });
    if (!inv) {
      return next(AppError.notFound("Invitation not found"));
    }

    await prisma.invitation.update({
      where: { id: inv.id },
      data: { status: "REVOKED" },
    });

    await recordAuditLog({
      workspaceId: ws.id,
      actorUserId: req.auth!.userId,
      action: "invitation.revoked",
      targetType: "invitation",
      targetId: inv.id,
      metadata: { email: inv.email },
    });

    res.status(200).json({ revoked: true, invitationId });
  } catch (err) {
    next(err);
  }
}

export async function getInvitationByToken(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = String(req.params.token);
    const inv = await prisma.invitation.findUnique({
      where: { token },
      include: {
        workspace: { select: { id: true, name: true, slug: true } },
        invitedBy: { select: { name: true } },
      },
    });

    if (!inv) {
      return next(AppError.notFound("Invitation not found"));
    }

    const isExpired = inv.expiresAt.getTime() < Date.now();
    res.status(200).json({
      invitation: {
        email: inv.email,
        role: inv.role,
        status: isExpired && inv.status === "PENDING" ? "EXPIRED" : inv.status,
        workspaceName: inv.workspace.name,
        workspaceSlug: inv.workspace.slug,
        invitedByName: inv.invitedBy.name,
        expiresAt: inv.expiresAt.toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function acceptInvitation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { token, name, password } = req.body as {
      token: string;
      name?: string;
      password?: string;
    };

    const result = await prisma.$transaction(async (tx) => {
      const inv = await tx.invitation.findUnique({
        where: { token },
        include: {
          workspace: { include: { subscription: true } },
        },
      });

      if (!inv) {
        throw AppError.notFound("Invitation token not found");
      }
      if (inv.status !== "PENDING") {
        throw AppError.badRequest(`Invitation is already ${inv.status.toLowerCase()}`);
      }
      if (inv.expiresAt.getTime() < Date.now()) {
        await tx.invitation.update({
          where: { id: inv.id },
          data: { status: "EXPIRED" },
        });
        throw AppError.badRequest("Invitation token has expired");
      }

      const plan = (inv.workspace.subscription?.plan ?? "FREE") as "FREE" | "PRO" | "TEAM";
      await consumeQuotaAtomic({
        workspaceId: inv.workspaceId,
        plan,
        metric: "SEATS",
        amount: 1,
        tx,
      });

      let user = await tx.user.findUnique({ where: { email: inv.email } });
      if (!user) {
        if (!password || password.length < 8) {
          throw AppError.badRequest(
            "Provide a password (min 8 characters) to create your account."
          );
        }
        user = await tx.user.create({
          data: {
            email: inv.email,
            name: name ?? inv.email.split("@")[0],
            passwordHash: await hashPassword(password),
          },
        });
      }

      const existing = await tx.workspaceMember.findUnique({
        where: { workspaceId_userId: { workspaceId: inv.workspaceId, userId: user.id } },
      });
      if (!existing) {
        await tx.workspaceMember.create({
          data: {
            workspaceId: inv.workspaceId,
            userId: user.id,
            role: inv.role,
          },
        });
      }

      await tx.invitation.update({
        where: { id: inv.id },
        data: { status: "ACCEPTED", acceptedAt: new Date() },
      });

      await recordAuditLog(
        {
          workspaceId: inv.workspaceId,
          actorUserId: user.id,
          action: "invitation.accepted",
          targetType: "user",
          targetId: user.id,
          metadata: { email: inv.email, role: inv.role },
        },
        tx
      );

      return { workspaceSlug: inv.workspace.slug, email: inv.email };
    });

    res.status(200).json({ accepted: true, ...result });
  } catch (err) {
    next(err);
  }
}
