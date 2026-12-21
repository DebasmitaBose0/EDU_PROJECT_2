import type { Prisma, PrismaClient } from "@prisma/client";
type DbClient = PrismaClient | Prisma.TransactionClient;
export declare function recordAuditLog(input: {
    workspaceId: string;
    actorUserId: string;
    action: string;
    targetType: string;
    targetId?: string | null;
    metadata?: Record<string, unknown>;
}, db?: DbClient): Promise<void>;
export declare function slugify(value: string): string;
export {};
