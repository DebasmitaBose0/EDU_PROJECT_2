import type { NextFunction, Request, Response } from "express";
/**
 * Per-tenant sliding-window API rate limiter keyed by workspaceId + plan tier.
 * Emits standard X-RateLimit-* headers and returns HTTP 429 with Retry-After when exceeded.
 * For multi-instance deployments, back `store` with Redis sorted sets (ZREMRANGEBYSCORE/ZADD).
 */
export declare function tierRateLimiter(req: Request, res: Response, next: NextFunction): void;
