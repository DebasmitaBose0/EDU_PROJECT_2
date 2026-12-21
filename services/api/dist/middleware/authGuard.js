"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authGuard = authGuard;
const errors_1 = require("../lib/errors");
const prisma_1 = require("../lib/prisma");
const tokens_1 = require("../lib/tokens");
async function authGuard(req, _res, next) {
    try {
        const cookieToken = req.cookies?.[tokens_1.ACCESS_COOKIE_NAME];
        const authHeader = req.headers.authorization;
        const bearerToken = authHeader?.startsWith("Bearer ")
            ? authHeader.slice(7).trim()
            : undefined;
        const token = cookieToken || bearerToken;
        if (!token) {
            return next(errors_1.AppError.unauthorized("Missing access token", "TOKEN_MISSING"));
        }
        let payload;
        try {
            payload = (0, tokens_1.verifyAccessToken)(token);
        }
        catch {
            return next(errors_1.AppError.unauthorized("Access token invalid or expired", "TOKEN_EXPIRED"));
        }
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: payload.sub },
            select: { id: true, email: true, name: true },
        });
        if (!user) {
            return next(errors_1.AppError.unauthorized("Account no longer exists", "USER_NOT_FOUND"));
        }
        req.auth = {
            userId: user.id,
            email: user.email,
            name: user.name,
        };
        return next();
    }
    catch (err) {
        return next(err);
    }
}
//# sourceMappingURL=authGuard.js.map