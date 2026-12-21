"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppError = void 0;
class AppError extends Error {
    statusCode;
    code;
    details;
    constructor(statusCode, code, message, details) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
        Object.setPrototypeOf(this, AppError.prototype);
    }
    static badRequest(message, details, code = "BAD_REQUEST") {
        return new AppError(400, code, message, details);
    }
    static unauthorized(message = "Authentication required", code = "UNAUTHORIZED") {
        return new AppError(401, code, message);
    }
    static forbidden(message = "You do not have permission to perform this action", code = "FORBIDDEN") {
        return new AppError(403, code, message);
    }
    static notFound(message = "Resource not found", code = "NOT_FOUND") {
        return new AppError(404, code, message);
    }
    static conflict(message, code = "CONFLICT") {
        return new AppError(409, code, message);
    }
    static paymentRequired(message, details, code = "SUBSCRIPTION_READ_ONLY") {
        return new AppError(402, code, message, details);
    }
    static tooManyRequests(message, details, code = "QUOTA_EXCEEDED") {
        return new AppError(429, code, message, details);
    }
}
exports.AppError = AppError;
//# sourceMappingURL=errors.js.map