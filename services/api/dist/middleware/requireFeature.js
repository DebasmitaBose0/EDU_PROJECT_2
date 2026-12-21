"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireFeature = requireFeature;
exports.requireSuperAdmin = requireSuperAdmin;
const shared_1 = require("@saas/shared");
const errors_1 = require("../lib/errors");
const prisma_1 = require("../lib/prisma");
function requireFeature(flag) {
    return (req, _res, next) => {
        if (!req.workspace) {
            return next(errors_1.AppError.unauthorized("Workspace context not initialized"));
        }
        if (!(0, shared_1.hasFeature)(req.workspace.plan, flag)) {
            const meta = shared_1.FEATURE_FLAG_META[flag];
            return next(errors_1.AppError.forbidden(`"${meta.label}" requires the ${meta.minPlan} plan or higher (current: ${req.workspace.plan}).`, "FEATURE_NOT_IN_PLAN"));
        }
        return next();
    };
}
async function requireSuperAdmin(req, _res, next) {
    try {
        if (!req.auth) {
            return next(errors_1.AppError.unauthorized());
        }
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: req.auth.userId },
            select: { isSuperAdmin: true },
        });
        if (!user?.isSuperAdmin) {
            return next(errors_1.AppError.forbidden("Platform super-admin access required.", "SUPER_ADMIN_REQUIRED"));
        }
        return next();
    }
    catch (err) {
        return next(err);
    }
}
//# sourceMappingURL=requireFeature.js.map