"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.REFRESH_COOKIE_NAME = exports.ACCESS_COOKIE_NAME = void 0;
exports.signAccessToken = signAccessToken;
exports.verifyAccessToken = verifyAccessToken;
exports.signRefreshToken = signRefreshToken;
exports.verifyRefreshToken = verifyRefreshToken;
exports.hashToken = hashToken;
exports.generateOpaqueId = generateOpaqueId;
const crypto_1 = __importDefault(require("crypto"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("./env");
exports.ACCESS_COOKIE_NAME = "saas_access_token";
exports.REFRESH_COOKIE_NAME = "saas_refresh_token";
function signAccessToken(user) {
    const payload = {
        sub: user.id,
        email: user.email,
        type: "access",
    };
    const options = {
        expiresIn: env_1.env.ACCESS_TOKEN_TTL,
    };
    return jsonwebtoken_1.default.sign(payload, env_1.env.JWT_ACCESS_SECRET, options);
}
function verifyAccessToken(token) {
    const decoded = jsonwebtoken_1.default.verify(token, env_1.env.JWT_ACCESS_SECRET);
    if (decoded.type !== "access" || !decoded.sub) {
        throw new Error("Invalid access token payload");
    }
    return decoded;
}
function signRefreshToken(params) {
    const payload = {
        sub: params.userId,
        jti: params.tokenId,
        fam: params.familyId,
        type: "refresh",
    };
    return jsonwebtoken_1.default.sign(payload, env_1.env.JWT_REFRESH_SECRET, {
        expiresIn: `${env_1.env.REFRESH_TOKEN_TTL_DAYS}d`,
    });
}
function verifyRefreshToken(token) {
    const decoded = jsonwebtoken_1.default.verify(token, env_1.env.JWT_REFRESH_SECRET);
    if (decoded.type !== "refresh" || !decoded.sub || !decoded.jti || !decoded.fam) {
        throw new Error("Invalid refresh token payload");
    }
    return decoded;
}
function hashToken(token) {
    return crypto_1.default.createHash("sha256").update(token).digest("hex");
}
function generateOpaqueId() {
    return crypto_1.default.randomUUID();
}
//# sourceMappingURL=tokens.js.map