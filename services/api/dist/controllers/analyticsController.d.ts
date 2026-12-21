import type { NextFunction, Request, Response } from "express";
export declare function getInvoices(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function getAnalytics(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function getAdminOverview(_req: Request, res: Response, next: NextFunction): Promise<void>;
