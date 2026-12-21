import crypto from "crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "./env";

export const ACCESS_COOKIE_NAME = "saas_access_token";
export const REFRESH_COOKIE_NAME = "saas_refresh_token";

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

export function signAccessToken(user: { id: string; email: string }): string {
  const payload: AccessTokenPayload = {
    sub: user.id,
    email: user.email,
    type: "access",
  };
  const options: SignOptions = {
    expiresIn: env.ACCESS_TOKEN_TTL as SignOptions["expiresIn"],
  };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, options);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
  if (decoded.type !== "access" || !decoded.sub) {
    throw new Error("Invalid access token payload");
  }
  return decoded;
}

export function signRefreshToken(params: {
  userId: string;
  tokenId: string;
  familyId: string;
}): string {
  const payload: RefreshTokenPayload = {
    sub: params.userId,
    jti: params.tokenId,
    fam: params.familyId,
    type: "refresh",
  };
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: `${env.REFRESH_TOKEN_TTL_DAYS}d`,
  });
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET) as RefreshTokenPayload;
  if (decoded.type !== "refresh" || !decoded.sub || !decoded.jti || !decoded.fam) {
    throw new Error("Invalid refresh token payload");
  }
  return decoded;
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function generateOpaqueId(): string {
  return crypto.randomUUID();
}
