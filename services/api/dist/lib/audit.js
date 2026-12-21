"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordAuditLog = recordAuditLog;
exports.slugify = slugify;
const prisma_1 = require("./prisma");
async function recordAuditLog(input, db = prisma_1.prisma) {
    await db.auditLog.create({
        data: {
            workspaceId: input.workspaceId,
            actorUserId: input.actorUserId,
            action: input.action,
            targetType: input.targetType,
            targetId: input.targetId ?? null,
            metadata: input.metadata
                ? input.metadata
                : undefined,
        },
    });
}
function slugify(value) {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .slice(0, 42);
}
//# sourceMappingURL=audit.js.map