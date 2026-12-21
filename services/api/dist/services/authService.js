"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.issueSessionTokens = issueSessionTokens;
exports.rotateRefreshToken = rotateRefreshToken;
exports.revokeRefreshToken = revokeRefreshToken;
exports.getUserWorkspaces = getUserWorkspaces;
const env_1 = require("../lib/env");
const errors_1 = require("../lib/errors");
const prisma_1 = require("../lib/prisma");
const tokens_1 = require("../lib/tokens");
async function issueSessionTokens(params) {
    const tokenId = (0, tokens_1.generateOpaqueId)();
    const familyId = params.familyId ?? (0, tokens_1.generateOpaqueId)();
    const accessToken = (0, tokens_1.signAccessToken)({ id: params.userId, email: params.email });
    const refreshToken = (0, tokens_1.signRefreshToken)({
        userId: params.userId,
        tokenId,
        familyId,
    });
    const expiresAt = new Date(Date.now() + env_1.env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
    await prisma_1.prisma.refreshToken.create({
        data: {
            id: tokenId,
            userId: params.userId,
            tokenHash: (0, tokens_1.hashToken)(refreshToken),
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
async function rotateRefreshToken(params) {
    let payload;
    try {
        payload = (0, tokens_1.verifyRefreshToken)(params.rawRefreshToken);
    }
    catch {
        throw errors_1.AppError.unauthorized("Invalid or expired refresh token", "REFRESH_INVALID");
    }
    const tokenHash = (0, tokens_1.hashToken)(params.rawRefreshToken);
    const existing = await prisma_1.prisma.refreshToken.findUnique({
        where: { tokenHash },
        include: { user: { select: { id: true, email: true } } },
    });
    if (!existing) {
        throw errors_1.AppError.unauthorized("Refresh token not recognized", "REFRESH_NOT_FOUND");
    }
    // Reuse detection: token was already rotated/revoked -> compromise suspected!
    if (existing.revokedAt) {
        await prisma_1.prisma.refreshToken.updateMany({
            where: { familyId: existing.familyId, revokedAt: null },
            data: { revokedAt: new Date() },
        });
        throw errors_1.AppError.unauthorized("Refresh token reuse detected. Session family revoked.", "REFRESH_REUSE_DETECTED");
    }
    if (existing.expiresAt.getTime() <= Date.now()) {
        await prisma_1.prisma.refreshToken.update({
            where: { id: existing.id },
            data: { revokedAt: new Date() },
        });
        throw errors_1.AppError.unauthorized("Refresh token expired", "REFRESH_EXPIRED");
    }
    const next = await issueSessionTokens({
        userId: existing.user.id,
        email: existing.user.email,
        familyId: existing.familyId,
        userAgent: params.userAgent,
        ipAddress: params.ipAddress,
    });
    await prisma_1.prisma.refreshToken.update({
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
async function revokeRefreshToken(rawRefreshToken) {
    if (!rawRefreshToken)
        return;
    const tokenHash = (0, tokens_1.hashToken)(rawRefreshToken);
    await prisma_1.prisma.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
    });
}
async function getUserWorkspaces(userId) {
    const memberships = await prisma_1.prisma.workspaceMember.findMany({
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
        role: m.role,
        plan: (m.workspace.subscription?.plan ?? "FREE"),
        subscriptionStatus: (m.workspace.subscription?.status ?? "ACTIVE"),
        memberCount: m.workspace._count.members,
        projectCount: m.workspace._count.projects,
        createdAt: m.workspace.createdAt.toISOString(),
    }));
}
//# sourceMappingURL=authService.js.map