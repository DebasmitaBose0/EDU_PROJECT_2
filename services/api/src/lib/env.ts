import dotenv from "dotenv";
import path from "path";
import { z } from "zod";

dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),
  COOKIE_DOMAIN: z.string().optional(),
  COOKIE_SECURE: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  BILLING_WEBHOOK_SECRET: z.string().min(8),
  BILLING_WEBHOOK_TOLERANCE_SECONDS: z.coerce.number().int().positive().default(300),
});

export const env = envSchema.parse({
  NODE_ENV: process.env.NODE_ENV,
  API_PORT: process.env.API_PORT,
  DATABASE_URL:
    process.env.DATABASE_URL ??
    "postgresql://postgres:postgrespassword@localhost:5432/saas_dashboard?schema=public",
  CORS_ORIGIN: process.env.CORS_ORIGIN,
  JWT_ACCESS_SECRET:
    process.env.JWT_ACCESS_SECRET ?? "dev-only-access-secret-change-in-production",
  JWT_REFRESH_SECRET:
    process.env.JWT_REFRESH_SECRET ?? "dev-only-refresh-secret-change-in-production",
  ACCESS_TOKEN_TTL: process.env.ACCESS_TOKEN_TTL,
  REFRESH_TOKEN_TTL_DAYS: process.env.REFRESH_TOKEN_TTL_DAYS,
  COOKIE_DOMAIN: process.env.COOKIE_DOMAIN || undefined,
  COOKIE_SECURE: process.env.COOKIE_SECURE,
  BILLING_WEBHOOK_SECRET:
    process.env.BILLING_WEBHOOK_SECRET ?? "whsec_dev_only_change_in_production",
  BILLING_WEBHOOK_TOLERANCE_SECONDS: process.env.BILLING_WEBHOOK_TOLERANCE_SECONDS,
});
