import type { Plan, Role, SubscriptionStatus, WorkspaceSummaryDTO } from "@saas/shared";
import { env } from "../lib/env";
import { AppError } from "../lib/errors";
import { prisma } from "../lib/prisma";
import {
  generateOpaqueId,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../lib/tokens";

export async function issueSessionTokens(params: {
  userId: string;
  email: string;
  familyId?: string;
  userAgent?: string;
  ipAddress?: string;
}): Promise<{ accessToken: string; refreshToken: string; tokenRecordId: string }> {
  const tokenId = generateOpaqueId();
  const familyId = params.familyId ?? generateOpaqueId();

  const accessToken = signAccessToken({ id: params.userId, email: params.email });
  const refreshToken = signRefreshToken({
    userId: params.userId,
    tokenId,
    familyId,
  });

  const expiresAt = new Date(
    Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  await prisma.refreshToken.create({
    data: {
      id: tokenId,
      userId: params.userId,
      tokenHash: hashToken(refreshToken),
      familyId,
      expiresAt,
      userAgent: params.userAgent ?? null,
      ipAddress: params.ipAddress ?? null,
    },
  });

  return { accessToken, refreshToken, tokenRecordId: tokenId };
}

/**
 * Performs refresh token rotation with reuse detection.
 * If an already-revoked token from a family is presented, all tokens in that family are revoked.
 */
export async function rotateRefreshToken(params: {
  rawRefreshToken: string;
  userAgent?: string;
  ipAddress?: string;
}): Promise<{ accessToken: string; refreshToken: string; userId: string }> {
  let payload;
  try {
    payload = verifyRefreshToken(params.rawRefreshToken);
  } catch {
    throw AppError.unauthorized("Invalid or expired refresh token", "REFRESH_INVALID");
  }

  const tokenHash = hashToken(params.rawRefreshToken);
  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: { select: { id: true, email: true } } },
  });

  if (!existing) {
    throw AppError.unauthorized("Refresh token not recognized", "REFRESH_NOT_FOUND");
  }

  // Reuse detection: token was already rotated/revoked -> compromise suspected!
  if (existing.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { familyId: existing.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw AppError.unauthorized(
      "Refresh token reuse detected. Session family revoked.",
      "REFRESH_REUSE_DETECTED"
    );
  }

  if (existing.expiresAt.getTime() <= Date.now()) {
    await prisma.refreshToken.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    });
    throw AppError.unauthorized("Refresh token expired", "REFRESH_EXPIRED");
  }

  const next = await issueSessionTokens({
    userId: existing.user.id,
    email: existing.user.email,
    familyId: existing.familyId,
    userAgent: params.userAgent,
    ipAddress: params.ipAddress,
  });

  await prisma.refreshToken.update({
    where: { id: existing.id },
    data: {
      revokedAt: new Date(),
      replacedByTokenId: next.tokenRecordId,
    },
  });

  return {
    accessToken: next.accessToken,
    refreshToken: next.refreshToken,
    userId: existing.user.id,
  };
}

export async function revokeRefreshToken(rawRefreshToken: string | undefined): Promise<void> {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getUserWorkspaces(userId: string): Promise<WorkspaceSummaryDTO[]> {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    include: {
      workspace: {
        include: {
          subscription: true,
          _count: {
            select: {
              members: true,
              projects: true,
            },
          },
        },
      },
    },
    orderBy: { joinedAt: "asc" },
  });

  return memberships.map((m) => ({
    id: m.workspace.id,
    name: m.workspace.name,
    slug: m.workspace.slug,
    role: m.role as Role,
    plan: (m.workspace.subscription?.plan ?? "FREE") as Plan,
    subscriptionStatus: (m.workspace.subscription?.status ?? "ACTIVE") as SubscriptionStatus,
    memberCount: m.workspace._count.members,
    projectCount: m.workspace._count.projects,
    createdAt: m.workspace.createdAt.toISOString(),
  }));
}
