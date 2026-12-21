"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setAuthCookies = setAuthCookies;
exports.clearAuthCookies = clearAuthCookies;
const env_1 = require("./env");
const tokens_1 = require("./tokens");
function baseCookieOptions() {
    return {
        httpOnly: true,
        sameSite: "lax",
        secure: env_1.env.COOKIE_SECURE || env_1.env.NODE_ENV === "production",
        path: "/",
        ...(env_1.env.COOKIE_DOMAIN ? { domain: env_1.env.COOKIE_DOMAIN } : {}),
    };
}
function setAuthCookies(res, accessToken, refreshToken) {
    res.cookie(tokens_1.ACCESS_COOKIE_NAME, accessToken, {
        ...baseCookieOptions(),
        maxAge: 15 * 60 * 1000, // 15 minutes
    });
    res.cookie(tokens_1.REFRESH_COOKIE_NAME, refreshToken, {
        ...baseCookieOptions(),
        maxAge: env_1.env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
    });
}
function clearAuthCookies(res) {
    const opts = baseCookieOptions();
    res.clearCookie(tokens_1.ACCESS_COOKIE_NAME, opts);
    res.clearCookie(tokens_1.REFRESH_COOKIE_NAME, opts);
}
//# sourceMappingURL=cookies.js.map