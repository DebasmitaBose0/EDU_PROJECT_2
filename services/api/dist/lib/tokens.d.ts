export declare const ACCESS_COOKIE_NAME = "saas_access_token";
export declare const REFRESH_COOKIE_NAME = "saas_refresh_token";
export interface AccessTokenPayload {
    sub: string;
    email: string;
    type: "access";
}
export interface RefreshTokenPayload {
    sub: string;
    jti: string;
    fam: string;
    type: "refresh";
}
export declare function signAccessToken(user: {
    id: string;
    email: string;
}): string;
export declare function verifyAccessToken(token: string): AccessTokenPayload;
export declare function signRefreshToken(params: {
    userId: string;
    tokenId: string;
    familyId: string;
}): string;
export declare function verifyRefreshToken(token: string): RefreshTokenPayload;
export declare function hashToken(token: string): string;
export declare function generateOpaqueId(): string;
