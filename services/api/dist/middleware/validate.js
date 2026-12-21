"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateBody = validateBody;
const errors_1 = require("../lib/errors");
function validateBody(schema) {
    return (req, _res, next) => {
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
            return next(errors_1.AppError.badRequest("Validation failed", parsed.error.flatten(), "VALIDATION_ERROR"));
        }
        req.body = parsed.data;
        return next();
    };
}
//# sourceMappingURL=validate.js.map