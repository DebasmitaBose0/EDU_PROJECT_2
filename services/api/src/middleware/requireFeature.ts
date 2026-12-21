import type { NextFunction, Request, Response } from "express";
import { FEATURE_FLAG_META, hasFeature, type FeatureFlag } from "@saas/shared";
import { AppError } from "../lib/errors";
import { prisma } from "../lib/prisma";

export function requireFeature(flag: FeatureFlag) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.workspace) {
      return next(AppError.unauthorized("Workspace context not initialized"));
    }

    if (!hasFeature(req.workspace.plan, flag)) {
      const meta = FEATURE_FLAG_META[flag];
      return next(
        AppError.forbidden(
          `"${meta.label}" requires the ${meta.minPlan} plan or higher (current: ${req.workspace.plan}).`,
          "FEATURE_NOT_IN_PLAN"
        )
      );
    }

    return next();
  };
}

export async function requireSuperAdmin(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.auth) {
      return next(AppError.unauthorized());
    }
    const user = await prisma.user.findUnique({
      where: { id: req.auth.userId },
      select: { isSuperAdmin: true },
    });
    if (!user?.isSuperAdmin) {
      return next(
        AppError.forbidden("Platform super-admin access required.", "SUPER_ADMIN_REQUIRED")
      );
    }
    return next();
  } catch (err) {
    return next(err);
  }
}
