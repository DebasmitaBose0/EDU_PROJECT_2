"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUsage = getUsage;
exports.runAiRequest = runAiRequest;
exports.createProject = createProject;
exports.deleteProject = deleteProject;
const audit_1 = require("../lib/audit");
const prisma_1 = require("../lib/prisma");
const quotaService_1 = require("../services/quotaService");
const errors_1 = require("../lib/errors");
async function getUsage(req, res, next) {
    try {
        const usage = await (0, quotaService_1.getWorkspaceUsageMeters)(req.workspace.id, req.workspace.plan);
        res.status(200).json({ usage });
    }
    catch (err) {
        next(err);
    }
}
async function runAiRequest(req, res, next) {
    try {
        const ws = req.workspace;
        const input = req.body;
        const result = await prisma_1.prisma.$transaction(async (tx) => {
            // Atomic quota check + increment before executing expensive AI work
            const aiQuota = await (0, quotaService_1.consumeQuotaAtomic)({
                workspaceId: ws.id,
                plan: ws.plan,
                metric: "AI_REQUESTS",
                amount: input.units,
                tx,
            });
            const apiQuota = await (0, quotaService_1.consumeQuotaAtomic)({
                workspaceId: ws.id,
                plan: ws.plan,
                metric: "API_CALLS",
                amount: 1,
                tx,
            });
            await (0, audit_1.recordAuditLog)({
                workspaceId: ws.id,
                actorUserId: req.auth.userId,
                action: "usage.ai_request_executed",
                targetType: "usage",
                metadata: { units: input.units, remainingAi: aiQuota.remaining },
            }, tx);
            return { aiQuota, apiQuota };
        });
        res.status(200).json({
            output: `[Simulated AI response for "${input.prompt.slice(0, 60)}"] Processed ${input.units} unit(s) for workspace ${ws.slug}.`,
            quota: result,
        });
    }
    catch (err) {
        next(err);
    }
}
async function createProject(req, res, next) {
    try {
        const ws = req.workspace;
        const input = req.body;
        const project = await prisma_1.prisma.$transaction(async (tx) => {
            await (0, quotaService_1.consumeQuotaAtomic)({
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
                    createdById: req.auth.userId,
                },
                include: { createdBy: { select: { name: true } } },
            });
            await (0, audit_1.recordAuditLog)({
                workspaceId: ws.id,
                actorUserId: req.auth.userId,
                action: "project.created",
                targetType: "project",
                targetId: created.id,
                metadata: { name: created.name },
            }, tx);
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
    }
    catch (err) {
        next(err);
    }
}
async function deleteProject(req, res, next) {
    try {
        const ws = req.workspace;
        const projectId = String(req.params.projectId);
        await prisma_1.prisma.$transaction(async (tx) => {
            const existing = await tx.project.findFirst({
                where: { id: projectId, workspaceId: ws.id },
                select: { id: true, name: true },
            });
            if (!existing) {
                throw errors_1.AppError.notFound("Project not found in this workspace");
            }
            await tx.project.delete({ where: { id: existing.id } });
            await (0, quotaService_1.decrementQuota)({ workspaceId: ws.id, metric: "PROJECTS", amount: 1, tx });
            await (0, audit_1.recordAuditLog)({
                workspaceId: ws.id,
                actorUserId: req.auth.userId,
                action: "project.deleted",
                targetType: "project",
                targetId: existing.id,
                metadata: { name: existing.name },
            }, tx);
        });
        res.status(200).json({ deleted: true, projectId });
    }
    catch (err) {
        next(err);
    }
}
//# sourceMappingURL=usageController.js.map