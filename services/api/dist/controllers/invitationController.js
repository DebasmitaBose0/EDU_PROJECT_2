"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listInvitations = listInvitations;
exports.createInvitation = createInvitation;
exports.revokeInvitation = revokeInvitation;
exports.getInvitationByToken = getInvitationByToken;
exports.acceptInvitation = acceptInvitation;
const crypto_1 = __importDefault(require("crypto"));
const shared_1 = require("@saas/shared");
const audit_1 = require("../lib/audit");
const errors_1 = require("../lib/errors");
const password_1 = require("../lib/password");
const prisma_1 = require("../lib/prisma");
const emailService_1 = require("../services/emailService");
const quotaService_1 = require("../services/quotaService");
async function listInvitations(req, res, next) {
    try {
        const invitations = await prisma_1.prisma.invitation.findMany({
            where: { workspaceId: req.workspace.id },
            include: { invitedBy: { select: { name: true } } },
            orderBy: { createdAt: "desc" },
        });
        res.status(200).json({
            invitations: invitations.map((inv) => ({
                id: inv.id,
                email: inv.email,
                role: inv.role,
                token: inv.token,
                status: inv.status,
                invitedByName: inv.invitedBy.name,
                expiresAt: inv.expiresAt.toISOString(),
                createdAt: inv.createdAt.toISOString(),
            })),
        });
    }
    catch (err) {
        next(err);
    }
}
async function createInvitation(req, res, next) {
    try {
        const { email, role } = req.body;
        const ws = req.workspace;
        if (!(0, shared_1.canManageRole)(ws.role, role)) {
            return next(errors_1.AppError.forbidden(`Your role (${ws.role}) cannot invite a member as ${role}.`, "ROLE_ESCALATION_DENIED"));
        }
        const token = crypto_1.default.randomBytes(24).toString("hex");
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        const invitation = await prisma_1.prisma.$transaction(async (tx) => {
            const existingMember = await tx.workspaceMember.findFirst({
                where: { workspaceId: ws.id, user: { email } },
            });
            if (existingMember) {
                throw errors_1.AppError.conflict("User is already a member of this workspace", "ALREADY_MEMBER");
            }
            const inv = await tx.invitation.create({
                data: {
                    workspaceId: ws.id,
                    email,
                    role,
                    token,
                    status: "PENDING",
                    invitedById: req.auth.userId,
                    expiresAt,
                },
                include: { invitedBy: { select: { name: true } } },
            });
            await (0, audit_1.recordAuditLog)({
                workspaceId: ws.id,
                actorUserId: req.auth.userId,
                action: "invitation.created",
                targetType: "invitation",
                targetId: inv.id,
                metadata: { email, role },
            }, tx);
            return inv;
        });
        const emailResult = await (0, emailService_1.sendWorkspaceInviteEmail)({
            to: email,
            workspaceName: ws.name,
            inviterName: req.auth.name,
            role,
            token,
        });
        res.status(201).json({
            invitation: {
                id: invitation.id,
                email: invitation.email,
                role: invitation.role,
                token: invitation.token,
                status: invitation.status,
                invitedByName: invitation.invitedBy.name,
                expiresAt: invitation.expiresAt.toISOString(),
                createdAt: invitation.createdAt.toISOString(),
            },
            email: emailResult,
        });
    }
    catch (err) {
        next(err);
    }
}
async function revokeInvitation(req, res, next) {
    try {
        const invitationId = String(req.params.invitationId);
        const ws = req.workspace;
        const inv = await prisma_1.prisma.invitation.findFirst({
            where: { id: invitationId, workspaceId: ws.id },
        });
        if (!inv) {
            return next(errors_1.AppError.notFound("Invitation not found"));
        }
        await prisma_1.prisma.invitation.update({
            where: { id: inv.id },
            data: { status: "REVOKED" },
        });
        await (0, audit_1.recordAuditLog)({
            workspaceId: ws.id,
            actorUserId: req.auth.userId,
            action: "invitation.revoked",
            targetType: "invitation",
            targetId: inv.id,
            metadata: { email: inv.email },
        });
        res.status(200).json({ revoked: true, invitationId });
    }
    catch (err) {
        next(err);
    }
}
async function getInvitationByToken(req, res, next) {
    try {
        const token = String(req.params.token);
        const inv = await prisma_1.prisma.invitation.findUnique({
            where: { token },
            include: {
                workspace: { select: { id: true, name: true, slug: true } },
                invitedBy: { select: { name: true } },
            },
        });
        if (!inv) {
            return next(errors_1.AppError.notFound("Invitation not found"));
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
    }
    catch (err) {
        next(err);
    }
}
async function acceptInvitation(req, res, next) {
    try {
        const { token, name, password } = req.body;
        const result = await prisma_1.prisma.$transaction(async (tx) => {
            const inv = await tx.invitation.findUnique({
                where: { token },
                include: {
                    workspace: { include: { subscription: true } },
                },
            });
            if (!inv) {
                throw errors_1.AppError.notFound("Invitation token not found");
            }
            if (inv.status !== "PENDING") {
                throw errors_1.AppError.badRequest(`Invitation is already ${inv.status.toLowerCase()}`);
            }
            if (inv.expiresAt.getTime() < Date.now()) {
                await tx.invitation.update({
                    where: { id: inv.id },
                    data: { status: "EXPIRED" },
                });
                throw errors_1.AppError.badRequest("Invitation token has expired");
            }
            const plan = (inv.workspace.subscription?.plan ?? "FREE");
            await (0, quotaService_1.consumeQuotaAtomic)({
                workspaceId: inv.workspaceId,
                plan,
                metric: "SEATS",
                amount: 1,
                tx,
            });
            let user = await tx.user.findUnique({ where: { email: inv.email } });
            if (!user) {
                if (!password || password.length < 8) {
                    throw errors_1.AppError.badRequest("Provide a password (min 8 characters) to create your account.");
                }
                user = await tx.user.create({
                    data: {
                        email: inv.email,
                        name: name ?? inv.email.split("@")[0],
                        passwordHash: await (0, password_1.hashPassword)(password),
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
            await (0, audit_1.recordAuditLog)({
                workspaceId: inv.workspaceId,
                actorUserId: user.id,
                action: "invitation.accepted",
                targetType: "user",
                targetId: user.id,
                metadata: { email: inv.email, role: inv.role },
            }, tx);
            return { workspaceSlug: inv.workspace.slug, email: inv.email };
        });
        res.status(200).json({ accepted: true, ...result });
    }
    catch (err) {
        next(err);
    }
}
//# sourceMappingURL=invitationController.js.map