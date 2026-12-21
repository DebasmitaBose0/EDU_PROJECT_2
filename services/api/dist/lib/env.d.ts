export declare const env: {
    NODE_ENV: "development" | "test" | "production";
    API_PORT: number;
    DATABASE_URL: string;
    CORS_ORIGIN: string;
    JWT_ACCESS_SECRET: string;
    JWT_REFRESH_SECRET: string;
    ACCESS_TOKEN_TTL: string;
    REFRESH_TOKEN_TTL_DAYS: number;
    COOKIE_SECURE: boolean;
    BILLING_WEBHOOK_SECRET: string;
    BILLING_WEBHOOK_TOLERANCE_SECONDS: number;
    COOKIE_DOMAIN?: string | undefined;
};
