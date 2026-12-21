"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
const client_1 = require("@prisma/client");
const errors_1 = require("../lib/errors");
const env_1 = require("../lib/env");
function errorHandler(err, _req, res, _next) {
    if (err instanceof errors_1.AppError) {
        res.status(err.statusCode).json({
            error: {
                code: err.code,
                message: err.message,
                ...(err.details !== undefined ? { details: err.details } : {}),
            },
        });
        return;
    }
    if (err instanceof client_1.Prisma.PrismaClientKnownRequestError) {
        if (err.code === "P2002") {
            res.status(409).json({
                error: {
                    code: "DUPLICATE_RESOURCE",
                    message: "A record with that unique value already exists.",
                },
            });
            return;
        }
        if (err.code === "P2025") {
            res.status(404).json({
                error: {
                    code: "NOT_FOUND",
                    message: "The requested record was not found.",
                },
            });
            return;
        }
    }
    console.error("[API ERROR]", err);
    res.status(500).json({
        error: {
            code: "INTERNAL_SERVER_ERROR",
            message: env_1.env.NODE_ENV === "production"
                ? "An unexpected server error occurred."
                : err instanceof Error
                    ? err.message
                    : "Unknown error",
        },
    });
}
//# sourceMappingURL=errorHandler.js.map