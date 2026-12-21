"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.webhookRouter = void 0;
const express_1 = require("express");
const billingController_1 = require("../controllers/billingController");
exports.webhookRouter = (0, express_1.Router)();
exports.webhookRouter.post("/billing", billingController_1.handleBillingWebhook);
exports.webhookRouter.post("/stripe", billingController_1.handleStripeWebhook);
//# sourceMappingURL=webhookRoutes.js.map