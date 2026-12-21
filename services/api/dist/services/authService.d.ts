import type { WorkspaceSummaryDTO } from "@saas/shared";
export declare function issueSessionTokens(params: {
    userId: string;
    email: string;
    familyId?: string;
    userAgent?: string;
    ipAddress?: string;
}): Promise<{
    accessToken: string;
    refreshToken: string;
    tokenRecordId: string;
}>;
/**
 * Performs refresh token rotation with reuse detection.
 * If an already-revoked token from a family is presented, all tokens in that family are revoked.
 */
export declare function rotateRefreshToken(params: {
    rawRefreshToken: string;
    userAgent?: string;
    ipAddress?: string;
}): Promise<{
    accessToken: string;
    refreshToken: string;
    userId: string;
}>;
export declare function revokeRefreshToken(rawRefreshToken: string | undefined): Promise<void>;
export declare function getUserWorkspaces(userId: string): Promise<WorkspaceSummaryDTO[]>;
