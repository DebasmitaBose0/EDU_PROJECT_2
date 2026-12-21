# PulseStack — Multi-Tenant SaaS Dashboard

Production-grade multi-tenant SaaS dashboard capstone built with **Next.js (App Router, TypeScript, Tailwind CSS)**, **Node.js (TypeScript, Express)**, **PostgreSQL**, and **Prisma**.

## Monorepo Structure

```text
├── apps/web              # Next.js App Router frontend (/(auth), /(dashboard)/[workspaceSlug], /settings/members, /settings/billing)
├── services/api          # Express + Prisma backend API (routes, controllers, middleware, services, prisma)
├── packages/shared       # Shared Zod schemas, plan limit constants, RBAC helpers, TypeScript DTOs
├── docker-compose.yml    # Local PostgreSQL 16 service
└── .env.example          # Environment variable template
```

## Local Setup

1. **Copy environment variables**
   ```bash
   cp .env.example .env
   cp .env services/api/.env
   ```
   Prisma CLI runs inside `services/api`, so having `services/api/.env` ensures `prisma:migrate` and `prisma:seed` always pick up `DATABASE_URL`. Also set `NEXT_PUBLIC_API_URL` and `API_INTERNAL_URL` in `apps/web/.env.local` if running with custom ports.

2. **Start PostgreSQL**
   ```bash
   docker compose up -d
   ```

3. **Install dependencies & generate Prisma client**
   ```bash
   npm install
   npm run build:shared
   npm run prisma:generate
   ```

4. **Run migrations & seed demo data**
   ```bash
   npm run prisma:migrate
   npm run prisma:seed
   ```

5. **Run API and Web apps (in separate terminals)**
   ```bash
   npm run dev:api   # http://localhost:4000
   npm run dev:web   # http://localhost:3000
   ```

## Seeded Demo Accounts

All seeded accounts use password: **`Password123!`**

| Email | Workspace Roles |
| --- | --- |
| `alice@acme.dev` | `OWNER` of `acme-ai` (`PRO` / `ACTIVE`), `ADMIN` of `northstar-ops` (`FREE` / `PAST_DUE`) |
| `ben@acme.dev` | `ADMIN` of `acme-ai` |
| `clara@acme.dev` | `MEMBER` of `acme-ai`, `OWNER` of `northstar-ops` |

`northstar-ops` is seeded at **19 / 20 AI Requests** and **`PAST_DUE`** status so you can immediately verify both the read-only grace-period banner and the HTTP `429` quota upgrade prompt after switching billing back to `ACTIVE` on `FREE`.

## Key Environment Variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `API_PORT` | Express API port (default `4000`) |
| `CORS_ORIGIN` | Allowed frontend origin(s) for credentialed cookie requests |
| `JWT_ACCESS_SECRET` | Secret for short-lived (`15m`) access JWTs |
| `JWT_REFRESH_SECRET` | Secret for rotating refresh JWTs |
| `COOKIE_SECURE` | Set to `true` in HTTPS production environments |
| `BILLING_WEBHOOK_SECRET` | Shared HMAC-SHA256 secret for `POST /api/webhooks/billing` |
| `BILLING_WEBHOOK_TOLERANCE_SECONDS` | Max age of webhook timestamps (default `300s`) |
| `NEXT_PUBLIC_API_URL` | Browser API base URL |
| `API_INTERNAL_URL` | Server-side Next.js RSC fetch base URL |

## Testing the Signed Billing Webhook

`POST /api/webhooks/billing` expects:
- Header: `x-billing-signature: t=<unix-seconds>,v1=<hmac-sha256-hex>`
- Signed message: `${timestamp}.${rawJsonBody}`

```bash
node -e '
const crypto = require("crypto");
const secret = process.env.BILLING_WEBHOOK_SECRET || "whsec_replace_with_strong_secret";
const ts = Math.floor(Date.now() / 1000);
const body = JSON.stringify({
  eventId: "evt_demo_001",
  type: "subscription.updated",
  data: {
    workspaceId: "<WORKSPACE_ID>",
    plan: "TEAM",
    status: "ACTIVE",
    currentPeriodEnd: new Date(Date.now() + 30 * 86400000).toISOString()
  }
});
const sig = crypto.createHmac("sha256", secret).update(`${ts}.${body}`).digest("hex");
console.log(`curl -X POST http://localhost:4000/api/webhooks/billing -H "Content-Type: application/json" -H "x-billing-signature: t=${ts},v1=${sig}" -d \x27${body}\x27`);
'
```

## Security Edge Cases Handled

- **Cross-tenant IDOR prevention**: Every tenant-scoped route passes through `workspaceContext`, which resolves `:workspaceSlug` strictly against `workspace_members` for `req.auth.userId` and returns `404` (not `403`) on unauthorized tenant lookups to avoid workspace enumeration. All project, member, usage, and audit queries include `workspaceId`.
- **Refresh token rotation & reuse detection**: Refresh tokens are stored hashed (`SHA-256`) in `refresh_tokens` with a `family_id`. Rotating revokes the old token; if a revoked token is ever replayed, the entire token family is immediately revoked.
- **Webhook signature verification & replay protection**: Express preserves `req.rawBody` before JSON parsing. Signatures are checked with `crypto.timingSafeEqual`, timestamps outside `BILLING_WEBHOOK_TOLERANCE_SECONDS` are rejected, and `billing_webhook_events.event_id` has a unique constraint inside the transaction for strict idempotency.
- **Atomic quota race-condition safety**: `consumeQuotaAtomic` executes a single conditional PostgreSQL `UPDATE "usage_records" SET used = used + $amount WHERE ... AND (used + $amount) <= "limit" RETURNING used, limit` inside a transaction. Concurrent requests cannot exceed plan quotas.
- **Read-only billing grace periods**: `PAST_DUE` and `CANCELLED` workspaces trigger a UI banner and `requireWritableSubscription` middleware returns HTTP `402` on write/metered routes while leaving billing recovery routes open for `OWNER`s.
