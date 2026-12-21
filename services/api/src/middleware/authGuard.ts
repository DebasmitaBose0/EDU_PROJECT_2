import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/errors";
import { prisma } from "../lib/prisma";
import { ACCESS_COOKIE_NAME, verifyAccessToken } from "../lib/tokens";

export async function authGuard(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const cookieToken = req.cookies?.[ACCESS_COOKIE_NAME] as string | undefined;
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : undefined;

    const token = cookieToken || bearerToken;
    if (!token) {
      return next(AppError.unauthorized("Missing access token", "TOKEN_MISSING"));
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      return next(AppError.unauthorized("Access token invalid or expired", "TOKEN_EXPIRED"));
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true },
    });

    if (!user) {
      return next(AppError.unauthorized("Account no longer exists", "USER_NOT_FOUND"));
    }

    req.auth = {
      userId: user.id,
      email: user.email,
      name: user.name,
    };
    return next();
  } catch (err) {
    return next(err);
  }
}
