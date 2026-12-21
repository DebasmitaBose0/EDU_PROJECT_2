"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const helmet_1 = __importDefault(require("helmet"));
const env_1 = require("./lib/env");
const errorHandler_1 = require("./middleware/errorHandler");
const authRoutes_1 = require("./routes/authRoutes");
const webhookRoutes_1 = require("./routes/webhookRoutes");
const workspaceRoutes_1 = require("./routes/workspaceRoutes");
const shared_1 = require("@saas/shared");
const invitationController = __importStar(require("./controllers/invitationController"));
const analyticsController = __importStar(require("./controllers/analyticsController"));
const authGuard_1 = require("./middleware/authGuard");
const requireFeature_1 = require("./middleware/requireFeature");
const validate_1 = require("./middleware/validate");
const app = (0, express_1.default)();
app.set("trust proxy", 1);
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: env_1.env.CORS_ORIGIN.split(",").map((s) => s.trim()),
    credentials: true,
}));
app.use((0, cookie_parser_1.default)());
// Preserve rawBody for HMAC webhook signature verification
app.use(express_1.default.json({
    limit: "1mb",
    verify: (req, _res, buf) => {
        req.rawBody = Buffer.from(buf);
    },
}));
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
app.use("/api/auth", authRoutes_1.authRouter);
app.use("/api/workspaces", workspaceRoutes_1.workspaceRouter);
app.use("/api/webhooks", webhookRoutes_1.webhookRouter);
// Tokenized invitation lookup & acceptance
app.get("/api/invitations/:token", invitationController.getInvitationByToken);
app.post("/api/invitations/accept", (0, validate_1.validateBody)(shared_1.acceptInvitationSchema), invitationController.acceptInvitation);
// Platform Super Admin overview
app.get("/api/admin/overview", authGuard_1.authGuard, requireFeature_1.requireSuperAdmin, analyticsController.getAdminOverview);
app.use((_req, res) => {
    res.status(404).json({
        error: { code: "NOT_FOUND", message: "Route not found" },
    });
});
app.use(errorHandler_1.errorHandler);
app.listen(env_1.env.API_PORT, () => {
    console.log(`SaaS API running on http://localhost:${env_1.env.API_PORT}`);
});
//# sourceMappingURL=index.js.map