import type { NextFunction, Request, Response } from "express";
import type { LoginInput, RegisterInput } from "@saas/shared";
import { slugify, recordAuditLog } from "../lib/audit";
import { clearAuthCookies, setAuthCookies } from "../lib/cookies";
import { AppError } from "../lib/errors";
import { hashPassword, verifyPassword } from "../lib/password";
import { prisma } from "../lib/prisma";
import { REFRESH_COOKIE_NAME } from "../lib/tokens";
import {
  getUserWorkspaces,
  issueSessionTokens,
  revokeRefreshToken,
  rotateRefreshToken,
} from "../services/authService";
import { ensurePeriodUsageRecords, getCurrentPeriodWindow } from "../services/quotaService";

export async function register(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = req.body as RegisterInput;

    const existing = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (existing) {
      return next(AppError.conflict("An account with that email already exists", "EMAIL_TAKEN"));
    }

    const passwordHash = await hashPassword(input.password);
    const baseSlug = slugify(input.workspaceName) || "workspace";
    const slugExists = await prisma.workspace.findUnique({
      where: { slug: baseSlug },
      select: { id: true },
    });
    const workspaceSlug = slugExists
      ? `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
      : baseSlug;

    const { periodStart, periodEnd } = getCurrentPeriodWindow();

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: input.name,
          email: input.email,
          passwordHash,
        },
        select: { id: true, name: true, email: true, isSuperAdmin: true, createdAt: true },
      });

      const workspace = await tx.workspace.create({
        data: {
          name: input.workspaceName,
          slug: workspaceSlug,
        },
      });

      await tx.workspaceMember.create({
        data: {
          workspaceId: workspace.id,
          userId: user.id,
          role: "OWNER",
        },
      });

      await tx.subscription.create({
        data: {
          workspaceId: workspace.id,
          plan: "FREE",
          status: "TRIALING",
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
        },
      });

      await ensurePeriodUsageRecords(workspace.id, "FREE", tx);
      await tx.usageRecord.update({
        where: {
          workspaceId_metric_periodStart: {
            workspaceId: workspace.id,
            metric: "SEATS",
            periodStart,
          },
        },
        data: { used: 1 },
      });

      await recordAuditLog(
        {
          workspaceId: workspace.id,
          actorUserId: user.id,
          action: "workspace.created",
          targetType: "workspace",
          targetId: workspace.id,
          metadata: { slug: workspace.slug },
        },
        tx
      );

      return { user, workspace };
    });

    const tokens = await issueSessionTokens({
      userId: created.user.id,
      email: created.user.email,
      userAgent: req.headers["user-agent"],
      ipAddress: req.ip,
    });

    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

    const workspaces = await getUserWorkspaces(created.user.id);
    res.status(201).json({
      user: {
        id: created.user.id,
        name: created.user.name,
        email: created.user.email,
        isSuperAdmin: created.user.isSuperAdmin,
        createdAt: created.user.createdAt.toISOString(),
      },
      workspaces,
      defaultWorkspaceSlug: created.workspace.slug,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = req.body as LoginInput;

    const user = await prisma.user.findUnique({
      where: { email: input.email },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        isSuperAdmin: true,
        createdAt: true,
      },
    });

    if (!user) {
      return next(AppError.unauthorized("Invalid email or password", "INVALID_CREDENTIALS"));
    }

    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      return next(AppError.unauthorized("Invalid email or password", "INVALID_CREDENTIALS"));
    }

    const tokens = await issueSessionTokens({
      userId: user.id,
      email: user.email,
      userAgent: req.headers["user-agent"],
      ipAddress: req.ip,
    });

    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

    const workspaces = await getUserWorkspaces(user.id);
    res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        isSuperAdmin: user.isSuperAdmin,
        createdAt: user.createdAt.toISOString(),
      },
      workspaces,
      defaultWorkspaceSlug: workspaces[0]?.slug ?? null,
    });
  } catch (err) {
    next(err);
  }
}

export async function refresh(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    if (!rawRefreshToken) {
      clearAuthCookies(res);
      return next(AppError.unauthorized("Missing refresh token", "REFRESH_MISSING"));
    }

    const rotated = await rotateRefreshToken({
      rawRefreshToken,
      userAgent: req.headers["user-agent"],
      ipAddress: req.ip,
    });

    setAuthCookies(res, rotated.accessToken, rotated.refreshToken);
    res.status(200).json({ ok: true });
  } catch (err) {
    clearAuthCookies(res);
    next(err);
  }
}

export async function logout(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    await revokeRefreshToken(rawRefreshToken);
    clearAuthCookies(res);
    res.status(200).json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function me(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.auth) {
      return next(AppError.unauthorized());
    }

    const user = await prisma.user.findUnique({
      where: { id: req.auth.userId },
      select: { id: true, name: true, email: true, isSuperAdmin: true, createdAt: true },
    });

    if (!user) {
      return next(AppError.unauthorized());
    }

    const workspaces = await getUserWorkspaces(user.id);
    res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        isSuperAdmin: user.isSuperAdmin,
        createdAt: user.createdAt.toISOString(),
      },
      workspaces,
    });
  } catch (err) {
    next(err);
  }
}
