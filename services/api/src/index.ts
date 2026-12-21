import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./lib/env";
import { errorHandler } from "./middleware/errorHandler";
import { authRouter } from "./routes/authRoutes";
import { webhookRouter } from "./routes/webhookRoutes";
import { workspaceRouter } from "./routes/workspaceRoutes";
import { acceptInvitationSchema } from "@saas/shared";
import * as invitationController from "./controllers/invitationController";
import * as analyticsController from "./controllers/analyticsController";
import { authGuard } from "./middleware/authGuard";
import { requireSuperAdmin } from "./middleware/requireFeature";
import { validateBody } from "./middleware/validate";

const app = express();

app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(",").map((s) => s.trim()),
    credentials: true,
  })
);
app.use(cookieParser());

// Preserve rawBody for HMAC webhook signature verification
app.use(
  express.json({
    limit: "1mb",
    verify: (req, _res, buf) => {
      (req as express.Request).rawBody = Buffer.from(buf);
    },
  })
);

app.get("/", (_req, res) => {
  res.status(200).json({
    service: "PulseStack Multi-Tenant SaaS API",
    health: "/health",
    frontend: "http://localhost:3001",
    endpoints: [
      "/api/auth",
      "/api/workspaces",
      "/api/webhooks/billing",
    ],
  });
});

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRouter);
app.use("/api/workspaces", workspaceRouter);
app.use("/api/webhooks", webhookRouter);

// Tokenized invitation lookup & acceptance
app.get("/api/invitations/:token", invitationController.getInvitationByToken);
app.post(
  "/api/invitations/accept",
  validateBody(acceptInvitationSchema),
  invitationController.acceptInvitation
);

// Platform Super Admin overview
app.get("/api/admin/overview", authGuard, requireSuperAdmin, analyticsController.getAdminOverview);

app.use((_req, res) => {
  res.status(404).json({
    error: { code: "NOT_FOUND", message: "Route not found" },
  });
});

app.use(errorHandler);

app.listen(env.API_PORT, () => {
  console.log(`SaaS API running on http://localhost:${env.API_PORT}`);
});
