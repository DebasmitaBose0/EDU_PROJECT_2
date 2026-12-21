import { Router } from "express";
import { handleBillingWebhook, handleStripeWebhook } from "../controllers/billingController";

export const webhookRouter = Router();

webhookRouter.post("/billing", handleBillingWebhook);
webhookRouter.post("/stripe", handleStripeWebhook);
