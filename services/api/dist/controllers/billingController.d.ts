import type { NextFunction, Request, Response } from "express";
export declare function getBilling(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function changePlan(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function handleBillingWebhook(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function createStripeCheckout(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function createStripePortal(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function handleStripeWebhook(req: Request, res: Response, next: NextFunction): Promise<void>;
