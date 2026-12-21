"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const zod_1 = require("zod");
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, "../../../.env") });
dotenv_1.default.config();
const envSchema = zod_1.z.object({
    NODE_ENV: zod_1.z.enum(["development", "test", "production"]).default("development"),
    API_PORT: zod_1.z.coerce.number().int().positive().default(4000),
    DATABASE_URL: zod_1.z.string().min(1),
    CORS_ORIGIN: zod_1.z.string().default("http://localhost:3000"),
    JWT_ACCESS_SECRET: zod_1.z.string().min(16),
    JWT_REFRESH_SECRET: zod_1.z.string().min(16),
    ACCESS_TOKEN_TTL: zod_1.z.string().default("15m"),
    REFRESH_TOKEN_TTL_DAYS: zod_1.z.coerce.number().int().positive().default(7),
    COOKIE_DOMAIN: zod_1.z.string().optional(),
    COOKIE_SECURE: zod_1.z
        .string()
        .optional()
        .transform((v) => v === "true"),
    BILLING_WEBHOOK_SECRET: zod_1.z.string().min(8),
    BILLING_WEBHOOK_TOLERANCE_SECONDS: zod_1.z.coerce.number().int().positive().default(300),
});
exports.env = envSchema.parse({
    NODE_ENV: process.env.NODE_ENV,
    API_PORT: process.env.API_PORT,
    DATABASE_URL: process.env.DATABASE_URL ??
        "postgresql://postgres:postgrespassword@localhost:5432/saas_dashboard?schema=public",
    CORS_ORIGIN: process.env.CORS_ORIGIN,
    JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET ?? "dev-only-access-secret-change-in-production",
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET ?? "dev-only-refresh-secret-change-in-production",
    ACCESS_TOKEN_TTL: process.env.ACCESS_TOKEN_TTL,
    REFRESH_TOKEN_TTL_DAYS: process.env.REFRESH_TOKEN_TTL_DAYS,
    COOKIE_DOMAIN: process.env.COOKIE_DOMAIN || undefined,
    COOKIE_SECURE: process.env.COOKIE_SECURE,
    BILLING_WEBHOOK_SECRET: process.env.BILLING_WEBHOOK_SECRET ?? "whsec_dev_only_change_in_production",
    BILLING_WEBHOOK_TOLERANCE_SECONDS: process.env.BILLING_WEBHOOK_TOLERANCE_SECONDS,
});
//# sourceMappingURL=env.js.map