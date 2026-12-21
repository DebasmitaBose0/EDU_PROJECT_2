import type { NextFunction, Request, Response } from "express";
export declare function listWorkspaces(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function createWorkspace(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function getDashboard(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function updateWorkspace(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function deleteWorkspace(req: Request, res: Response, next: NextFunction): Promise<void>;
