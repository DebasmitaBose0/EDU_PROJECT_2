"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listMembers = listMembers;
exports.inviteMember = inviteMember;
exports.updateMemberRole = updateMemberRole;
exports.removeMember = removeMember;
const crypto_1 = __importDefault(require("crypto"));
const shared_1 = require("@saas/shared");
const audit_1 = require("../lib/audit");
const errors_1 = require("../lib/errors");
const password_1 = require("../lib/password");
const prisma_1 = require("../lib/prisma");
const quotaService_1 = require("../services/quotaService");
async function listMembers(req, res, next) {
    try {
        const members = await prisma_1.prisma.workspaceMember.findMany({
            where: { workspaceId: req.workspace.id },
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
                role: m.role,
                joinedAt: m.joinedAt.toISOString(),
            })),
        });
    }
    catch (err) {
        next(err);
    }
}
async function inviteMember(req, res, next) {
    try {
        const input = req.body;
        const ws = req.workspace;
        if (!(0, shared_1.canManageRole)(ws.role, input.role)) {
            return next(errors_1.AppError.forbidden(`Your role (${ws.role}) cannot invite a member as ${input.role}.`, "ROLE_ESCALATION_DENIED"));
        }
        const member = await prisma_1.prisma.$transaction(async (tx) => {
            // Atomically reserve a seat quota slot before creating membership
            await (0, quotaService_1.consumeQuotaAtomic)({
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
                const tempPasswordHash = await (0, password_1.hashPassword)(crypto_1.default.randomBytes(16).toString("hex"));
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
                throw errors_1.AppError.conflict("User is already a member of this workspace", "ALREADY_MEMBER");
            }
            const created = await tx.workspaceMember.create({
                data: {
                    workspaceId: ws.id,
                    userId: user.id,
                    role: input.role,
                },
                include: { user: { select: { id: true, name: true, email: true } } },
            });
            await (0, audit_1.recordAuditLog)({
                workspaceId: ws.id,
                actorUserId: req.auth.userId,
                action: "member.invited",
                targetType: "user",
                targetId: user.id,
                metadata: { email: user.email, role: input.role },
            }, tx);
            return created;
        });
        res.status(201).json({
            member: {
                id: member.id,
                userId: member.userId,
                name: member.user.name,
                email: member.user.email,
                role: member.role,
                joinedAt: member.joinedAt.toISOString(),
            },
        });
    }
    catch (err) {
        next(err);
    }
}
async function updateMemberRole(req, res, next) {
    try {
        const memberId = String(req.params.memberId);
        const { role: nextRole } = req.body;
        const ws = req.workspace;
        const updated = await prisma_1.prisma.$transaction(async (tx) => {
            const target = await tx.workspaceMember.findFirst({
                where: { id: memberId, workspaceId: ws.id },
                include: { user: { select: { id: true, name: true, email: true } } },
            });
            if (!target) {
                throw errors_1.AppError.notFound("Workspace member not found");
            }
            if (!(0, shared_1.canManageRole)(ws.role, target.role) || !(0, shared_1.canManageRole)(ws.role, nextRole)) {
                throw errors_1.AppError.forbidden(`Your role (${ws.role}) cannot change ${target.role} to ${nextRole}.`, "ROLE_ESCALATION_DENIED");
            }
            if (target.role === "OWNER" && nextRole !== "OWNER") {
                const ownerCount = await tx.workspaceMember.count({
                    where: { workspaceId: ws.id, role: "OWNER" },
                });
                if (ownerCount <= 1) {
                    throw errors_1.AppError.badRequest("Cannot demote the last OWNER of the workspace.", undefined, "LAST_OWNER");
                }
            }
            const saved = await tx.workspaceMember.update({
                where: { id: target.id },
                data: { role: nextRole },
                include: { user: { select: { id: true, name: true, email: true } } },
            });
            await (0, audit_1.recordAuditLog)({
                workspaceId: ws.id,
                actorUserId: req.auth.userId,
                action: "member.role_changed",
                targetType: "user",
                targetId: target.userId,
                metadata: { from: target.role, to: nextRole, email: target.user.email },
            }, tx);
            return saved;
        });
        res.status(200).json({
            member: {
                id: updated.id,
                userId: updated.userId,
                name: updated.user.name,
                email: updated.user.email,
                role: updated.role,
                joinedAt: updated.joinedAt.toISOString(),
            },
        });
    }
    catch (err) {
        next(err);
    }
}
async function removeMember(req, res, next) {
    try {
        const memberId = String(req.params.memberId);
        const ws = req.workspace;
        await prisma_1.prisma.$transaction(async (tx) => {
            const target = await tx.workspaceMember.findFirst({
                where: { id: memberId, workspaceId: ws.id },
                include: { user: { select: { email: true } } },
            });
            if (!target) {
                throw errors_1.AppError.notFound("Workspace member not found");
            }
            if (!(0, shared_1.canManageRole)(ws.role, target.role)) {
                throw errors_1.AppError.forbidden(`Your role (${ws.role}) cannot remove a ${target.role}.`);
            }
            if (target.role === "OWNER") {
                const ownerCount = await tx.workspaceMember.count({
                    where: { workspaceId: ws.id, role: "OWNER" },
                });
                if (ownerCount <= 1) {
                    throw errors_1.AppError.badRequest("Cannot remove the last OWNER of the workspace.", undefined, "LAST_OWNER");
                }
            }
            await tx.workspaceMember.delete({ where: { id: target.id } });
            await (0, quotaService_1.decrementQuota)({ workspaceId: ws.id, metric: "SEATS", amount: 1, tx });
            await (0, audit_1.recordAuditLog)({
                workspaceId: ws.id,
                actorUserId: req.auth.userId,
                action: "member.removed",
                targetType: "user",
                targetId: target.userId,
                metadata: { email: target.user.email, role: target.role },
            }, tx);
        });
        res.status(200).json({ removed: true, memberId });
    }
    catch (err) {
        next(err);
    }
}
//# sourceMappingURL=memberController.js.map