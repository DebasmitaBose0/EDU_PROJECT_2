import type { NextFunction, Request, Response } from "express";
import type { ZodSchema } from "zod";
import { AppError } from "../lib/errors";

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(
        AppError.badRequest("Validation failed", parsed.error.flatten(), "VALIDATION_ERROR")
      );
    }
    req.body = parsed.data;
    return next();
  };
}
