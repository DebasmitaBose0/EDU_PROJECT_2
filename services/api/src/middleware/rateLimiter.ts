import type { NextFunction, Request, Response } from "express";
import { TIER_RATE_LIMITS, type Plan } from "@saas/shared";
import { AppError } from "../lib/errors";

interface WindowEntry {
  timestamps: number[];
}

const WINDOW_MS = 60 * 1000;
const store = new Map<string, WindowEntry>();

/**
 * Per-tenant sliding-window API rate limiter keyed by workspaceId + plan tier.
 * Emits standard X-RateLimit-* headers and returns HTTP 429 with Retry-After when exceeded.
 * For multi-instance deployments, back `store` with Redis sorted sets (ZREMRANGEBYSCORE/ZADD).
 */
export function tierRateLimiter(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const workspace = req.workspace;
  if (!workspace) {
    return next();
  }

  const plan: Plan = workspace.plan;
  const limit = TIER_RATE_LIMITS[plan].requestsPerMinute;
  const key = `${workspace.id}`;
  const now = Date.now();
  const cutoff = now - WINDOW_MS;

  const entry = store.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

  const remainingBefore = Math.max(0, limit - entry.timestamps.length);
  const resetAtSeconds = Math.ceil(
    ((entry.timestamps[0] ?? now) + WINDOW_MS) / 1000
  );

  res.setHeader("X-RateLimit-Limit", String(limit));
  res.setHeader("X-RateLimit-Reset", String(resetAtSeconds));

  if (entry.timestamps.length >= limit) {
    const retryAfter = Math.max(1, Math.ceil(((entry.timestamps[0] ?? now) + WINDOW_MS - now) / 1000));
    res.setHeader("X-RateLimit-Remaining", "0");
    res.setHeader("Retry-After", String(retryAfter));
    return next(
      AppError.tooManyRequests(
        `API rate limit exceeded for ${plan} plan (${limit} requests/min). Retry in ${retryAfter}s or upgrade your tier.`,
        { plan, limit, retryAfterSeconds: retryAfter },
        "RATE_LIMIT_EXCEEDED"
      )
    );
  }

  entry.timestamps.push(now);
  store.set(key, entry);
  res.setHeader("X-RateLimit-Remaining", String(Math.max(0, remainingBefore - 1)));
  return next();
}
