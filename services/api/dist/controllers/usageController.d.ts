import type { NextFunction, Request, Response } from "express";
export declare function getUsage(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function runAiRequest(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function createProject(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function deleteProject(req: Request, res: Response, next: NextFunction): Promise<void>;
