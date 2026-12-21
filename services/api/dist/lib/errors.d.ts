export declare class AppError extends Error {
    readonly statusCode: number;
    readonly code: string;
    readonly details?: unknown;
    constructor(statusCode: number, code: string, message: string, details?: unknown);
    static badRequest(message: string, details?: unknown, code?: string): AppError;
    static unauthorized(message?: string, code?: string): AppError;
    static forbidden(message?: string, code?: string): AppError;
    static notFound(message?: string, code?: string): AppError;
    static conflict(message: string, code?: string): AppError;
    static paymentRequired(message: string, details?: unknown, code?: string): AppError;
    static tooManyRequests(message: string, details?: unknown, code?: string): AppError;
}
