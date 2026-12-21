import type { NextFunction, Request, Response } from "express";
import { type FeatureFlag } from "@saas/shared";
export declare function requireFeature(flag: FeatureFlag): (req: Request, _res: Response, next: NextFunction) => void;
export declare function requireSuperAdmin(req: Request, _res: Response, next: NextFunction): Promise<void>;
