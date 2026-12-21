"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = register;
exports.login = login;
exports.refresh = refresh;
exports.logout = logout;
exports.me = me;
const audit_1 = require("../lib/audit");
const cookies_1 = require("../lib/cookies");
const errors_1 = require("../lib/errors");
const password_1 = require("../lib/password");
const prisma_1 = require("../lib/prisma");
const tokens_1 = require("../lib/tokens");
const authService_1 = require("../services/authService");
const quotaService_1 = require("../services/quotaService");
async function register(req, res, next) {
    try {
        const input = req.body;
        const existing = await prisma_1.prisma.user.findUnique({
            where: { email: input.email },
            select: { id: true },
        });
        if (existing) {
            return next(errors_1.AppError.conflict("An account with that email already exists", "EMAIL_TAKEN"));
        }
        const passwordHash = await (0, password_1.hashPassword)(input.password);
        const baseSlug = (0, audit_1.slugify)(input.workspaceName) || "workspace";
        const slugExists = await prisma_1.prisma.workspace.findUnique({
            where: { slug: baseSlug },
            select: { id: true },
        });
        const workspaceSlug = slugExists
            ? `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
            : baseSlug;
        const { periodStart, periodEnd } = (0, quotaService_1.getCurrentPeriodWindow)();
        const created = await prisma_1.prisma.$transaction(async (tx) => {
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
            await (0, quotaService_1.ensurePeriodUsageRecords)(workspace.id, "FREE", tx);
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
            await (0, audit_1.recordAuditLog)({
                workspaceId: workspace.id,
                actorUserId: user.id,
                action: "workspace.created",
                targetType: "workspace",
                targetId: workspace.id,
                metadata: { slug: workspace.slug },
            }, tx);
            return { user, workspace };
        });
        const tokens = await (0, authService_1.issueSessionTokens)({
            userId: created.user.id,
            email: created.user.email,
            userAgent: req.headers["user-agent"],
            ipAddress: req.ip,
        });
        (0, cookies_1.setAuthCookies)(res, tokens.accessToken, tokens.refreshToken);
        const workspaces = await (0, authService_1.getUserWorkspaces)(created.user.id);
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
    }
    catch (err) {
        next(err);
    }
}
async function login(req, res, next) {
    try {
        const input = req.body;
        const user = await prisma_1.prisma.user.findUnique({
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
            return next(errors_1.AppError.unauthorized("Invalid email or password", "INVALID_CREDENTIALS"));
        }
        const valid = await (0, password_1.verifyPassword)(input.password, user.passwordHash);
        if (!valid) {
            return next(errors_1.AppError.unauthorized("Invalid email or password", "INVALID_CREDENTIALS"));
        }
        const tokens = await (0, authService_1.issueSessionTokens)({
            userId: user.id,
            email: user.email,
            userAgent: req.headers["user-agent"],
            ipAddress: req.ip,
        });
        (0, cookies_1.setAuthCookies)(res, tokens.accessToken, tokens.refreshToken);
        const workspaces = await (0, authService_1.getUserWorkspaces)(user.id);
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
    }
    catch (err) {
        next(err);
    }
}
async function refresh(req, res, next) {
    try {
        const rawRefreshToken = req.cookies?.[tokens_1.REFRESH_COOKIE_NAME];
        if (!rawRefreshToken) {
            (0, cookies_1.clearAuthCookies)(res);
            return next(errors_1.AppError.unauthorized("Missing refresh token", "REFRESH_MISSING"));
        }
        const rotated = await (0, authService_1.rotateRefreshToken)({
            rawRefreshToken,
            userAgent: req.headers["user-agent"],
            ipAddress: req.ip,
        });
        (0, cookies_1.setAuthCookies)(res, rotated.accessToken, rotated.refreshToken);
        res.status(200).json({ ok: true });
    }
    catch (err) {
        (0, cookies_1.clearAuthCookies)(res);
        next(err);
    }
}
async function logout(req, res, next) {
    try {
        const rawRefreshToken = req.cookies?.[tokens_1.REFRESH_COOKIE_NAME];
        await (0, authService_1.revokeRefreshToken)(rawRefreshToken);
        (0, cookies_1.clearAuthCookies)(res);
        res.status(200).json({ ok: true });
    }
    catch (err) {
        next(err);
    }
}
async function me(req, res, next) {
    try {
        if (!req.auth) {
            return next(errors_1.AppError.unauthorized());
        }
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: req.auth.userId },
            select: { id: true, name: true, email: true, isSuperAdmin: true, createdAt: true },
        });
        if (!user) {
            return next(errors_1.AppError.unauthorized());
        }
        const workspaces = await (0, authService_1.getUserWorkspaces)(user.id);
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
    }
    catch (err) {
        next(err);
    }
}
//# sourceMappingURL=authController.js.map