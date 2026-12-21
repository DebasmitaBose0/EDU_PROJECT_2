"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyWebhookSignature = verifyWebhookSignature;
exports.processBillingWebhook = processBillingWebhook;
exports.signBillingWebhookPayload = signBillingWebhookPayload;
const crypto_1 = __importDefault(require("crypto"));
const shared_1 = require("@saas/shared");
const env_1 = require("../lib/env");
const errors_1 = require("../lib/errors");
const prisma_1 = require("../lib/prisma");
const quotaService_1 = require("./quotaService");
/**
 * Expected signature header format:
 *   x-billing-signature: t=<unix-seconds>,v1=<hmac-sha256-hex>
 * Signed payload: `${timestamp}.${rawBody}`
 */
function verifyWebhookSignature(rawBody, signatureHeader) {
    if (!signatureHeader) {
        throw errors_1.AppError.unauthorized("Missing x-billing-signature header", "WEBHOOK_SIGNATURE_MISSING");
    }
    const parts = Object.fromEntries(signatureHeader.split(",").map((segment) => {
        const [key, value] = segment.trim().split("=");
        return [key, value];
    }));
    const timestampStr = parts["t"];
    const receivedSig = parts["v1"];
    if (!timestampStr || !receivedSig) {
        throw errors_1.AppError.unauthorized("Malformed webhook signature header", "WEBHOOK_SIGNATURE_INVALID");
    }
    const timestamp = Number(timestampStr);
    if (!Number.isFinite(timestamp)) {
        throw errors_1.AppError.unauthorized("Invalid webhook timestamp", "WEBHOOK_TIMESTAMP_INVALID");
    }
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (Math.abs(nowSeconds - timestamp) > env_1.env.BILLING_WEBHOOK_TOLERANCE_SECONDS) {
        throw errors_1.AppError.unauthorized("Webhook timestamp outside allowed tolerance window (possible replay attack)", "WEBHOOK_TIMESTAMP_EXPIRED");
    }
    const signedPayload = `${timestampStr}.${rawBody.toString("utf8")}`;
    const expectedSig = crypto_1.default
        .createHmac("sha256", env_1.env.BILLING_WEBHOOK_SECRET)
        .update(signedPayload, "utf8")
        .digest("hex");
    const expectedBuf = Buffer.from(expectedSig, "hex");
    const receivedBuf = Buffer.from(receivedSig, "hex");
    if (expectedBuf.length !== receivedBuf.length ||
        !crypto_1.default.timingSafeEqual(expectedBuf, receivedBuf)) {
        throw errors_1.AppError.unauthorized("Invalid webhook signature", "WEBHOOK_SIGNATURE_MISMATCH");
    }
}
async function processBillingWebhook(rawBody, signatureHeader) {
    verifyWebhookSignature(rawBody, signatureHeader);
    let json;
    try {
        json = JSON.parse(rawBody.toString("utf8"));
    }
    catch {
        throw errors_1.AppError.badRequest("Invalid JSON webhook payload", undefined, "INVALID_JSON");
    }
    const parsed = shared_1.billingWebhookEventSchema.safeParse(json);
    if (!parsed.success) {
        throw errors_1.AppError.badRequest("Invalid billing webhook payload schema", parsed.error.flatten(), "INVALID_WEBHOOK_PAYLOAD");
    }
    const event = parsed.data;
    try {
        await prisma_1.prisma.$transaction(async (tx) => {
            // Idempotency lock: unique constraint on event_id guarantees each event is applied once.
            await tx.billingWebhookEvent.create({
                data: {
                    eventId: event.eventId,
                    eventType: event.type,
                    payload: event,
                },
            });
            const workspace = await tx.workspace.findUnique({
                where: { id: event.data.workspaceId },
                select: { id: true },
            });
            if (!workspace) {
                throw errors_1.AppError.notFound("Workspace referenced in webhook not found");
            }
            const now = new Date();
            const periodEnd = new Date(event.data.currentPeriodEnd);
            const gracePeriodEndsAt = event.data.gracePeriodEndsAt
                ? new Date(event.data.gracePeriodEndsAt)
                : event.data.status === "PAST_DUE"
                    ? new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
                    : null;
            await tx.subscription.upsert({
                where: { workspaceId: event.data.workspaceId },
                update: {
                    plan: event.data.plan,
                    status: event.data.status,
                    currentPeriodEnd: periodEnd,
                    gracePeriodEndsAt,
                    ...(event.data.stripeCustomerId
                        ? { stripeCustomerId: event.data.stripeCustomerId }
                        : {}),
                    ...(event.data.stripeSubscriptionId
                        ? { stripeSubscriptionId: event.data.stripeSubscriptionId }
                        : {}),
                },
                create: {
                    workspaceId: event.data.workspaceId,
                    plan: event.data.plan,
                    status: event.data.status,
                    currentPeriodStart: now,
                    currentPeriodEnd: periodEnd,
                    gracePeriodEndsAt,
                    stripeCustomerId: event.data.stripeCustomerId ?? null,
                    stripeSubscriptionId: event.data.stripeSubscriptionId ?? null,
                },
            });
            await (0, quotaService_1.syncPlanLimitsOnUsageRecords)(event.data.workspaceId, event.data.plan, tx);
        });
        return { status: "processed", eventId: event.eventId };
    }
    catch (err) {
        // P2002 on billing_webhook_events.event_id means this event was already processed.
        if (err instanceof Error &&
            "code" in err &&
            err.code === "P2002") {
            return { status: "duplicate", eventId: event.eventId };
        }
        throw err;
    }
}
/**
 * Helper to sign a webhook payload (useful in tests and local curl scripts).
 */
function signBillingWebhookPayload(rawPayload, timestamp) {
    const ts = timestamp ?? Math.floor(Date.now() / 1000);
    const sig = crypto_1.default
        .createHmac("sha256", env_1.env.BILLING_WEBHOOK_SECRET)
        .update(`${ts}.${rawPayload}`, "utf8")
        .digest("hex");
    return `t=${ts},v1=${sig}`;
}
//# sourceMappingURL=billingWebhook.js.map