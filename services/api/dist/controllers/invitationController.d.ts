import type { NextFunction, Request, Response } from "express";
export declare function listInvitations(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function createInvitation(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function revokeInvitation(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function getInvitationByToken(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function acceptInvitation(req: Request, res: Response, next: NextFunction): Promise<void>;
