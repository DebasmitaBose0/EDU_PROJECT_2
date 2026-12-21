"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getBilling = getBilling;
exports.changePlan = changePlan;
exports.handleBillingWebhook = handleBillingWebhook;
exports.createStripeCheckout = createStripeCheckout;
exports.createStripePortal = createStripePortal;
exports.handleStripeWebhook = handleStripeWebhook;
const shared_1 = require("@saas/shared");
const audit_1 = require("../lib/audit");
const prisma_1 = require("../lib/prisma");
const emailService_1 = require("../services/emailService");
const quotaService_1 = require("../services/quotaService");
const billingWebhook_1 = require("../services/billingWebhook");
const stripeService_1 = require("../services/stripeService");
async function getBilling(req, res, next) {
    try {
        const ws = req.workspace;
        const subscription = await prisma_1.prisma.subscription.findUnique({
            where: { workspaceId: ws.id },
        });
        const plan = (subscription?.plan ?? "FREE");
        const status = (subscription?.status ?? "ACTIVE");
        res.status(200).json({
            billing: {
                workspaceId: ws.id,
                plan,
                status,
                currentPeriodStart: (subscription?.currentPeriodStart ?? new Date()).toISOString(),
                currentPeriodEnd: (subscription?.currentPeriodEnd ?? new Date()).toISOString(),
                gracePeriodEndsAt: subscription?.gracePeriodEndsAt?.toISOString() ?? null,
                isReadOnly: (0, shared_1.isWorkspaceReadOnly)(status),
                priceMonthlyUsd: shared_1.PLAN_LIMITS[plan].priceMonthlyUsd,
                stripeCustomerId: subscription?.stripeCustomerId ?? null,
                stripeSubscriptionId: subscription?.stripeSubscriptionId ?? null,
            },
            plans: shared_1.PLAN_LIMITS,
        });
    }
    catch (err) {
        next(err);
    }
}
async function changePlan(req, res, next) {
    try {
        const ws = req.workspace;
        const { plan } = req.body;
        const { periodStart, periodEnd } = (0, quotaService_1.getCurrentPeriodWindow)();
        const updated = await prisma_1.prisma.$transaction(async (tx) => {
            const prev = await tx.subscription.findUnique({
                where: { workspaceId: ws.id },
                select: { plan: true, status: true },
            });
            const sub = await tx.subscription.upsert({
                where: { workspaceId: ws.id },
                update: {
                    plan,
                    status: "ACTIVE",
                    currentPeriodStart: periodStart,
                    currentPeriodEnd: periodEnd,
                    gracePeriodEndsAt: null,
                },
                create: {
                    workspaceId: ws.id,
                    plan,
                    status: "ACTIVE",
                    currentPeriodStart: periodStart,
                    currentPeriodEnd: periodEnd,
                },
            });
            await (0, quotaService_1.syncPlanLimitsOnUsageRecords)(ws.id, plan, tx);
            const amountUsd = shared_1.PLAN_LIMITS[plan].priceMonthlyUsd;
            const invoiceNumber = `INV-${ws.slug.slice(0, 5).toUpperCase()}-${Date.now().toString().slice(-6)}`;
            await tx.invoice.create({
                data: {
                    workspaceId: ws.id,
                    invoiceNumber,
                    plan,
                    amountCents: amountUsd * 100,
                    currency: "usd",
                    status: "PAID",
                    periodStart,
                    periodEnd,
                    paidAt: new Date(),
                },
            });
            await (0, audit_1.recordAuditLog)({
                workspaceId: ws.id,
                actorUserId: req.auth.userId,
                action: "billing.plan_changed",
                targetType: "subscription",
                targetId: sub.id,
                metadata: { from: prev?.plan ?? "FREE", to: plan, previousStatus: prev?.status ?? null, invoiceNumber },
            }, tx);
            return { sub, invoiceNumber, amountUsd };
        });
        await (0, emailService_1.sendBillingPlanChangedEmail)({
            to: req.auth.email,
            workspaceName: ws.name,
            plan,
            invoiceNumber: updated.invoiceNumber,
            amountUsd: updated.amountUsd,
        });
        res.status(200).json({
            billing: {
                workspaceId: ws.id,
                plan: updated.sub.plan,
                status: updated.sub.status,
                currentPeriodStart: updated.sub.currentPeriodStart.toISOString(),
                currentPeriodEnd: updated.sub.currentPeriodEnd.toISOString(),
                gracePeriodEndsAt: updated.sub.gracePeriodEndsAt?.toISOString() ?? null,
                isReadOnly: (0, shared_1.isWorkspaceReadOnly)(updated.sub.status),
                priceMonthlyUsd: shared_1.PLAN_LIMITS[updated.sub.plan].priceMonthlyUsd,
                stripeCustomerId: updated.sub.stripeCustomerId,
                stripeSubscriptionId: updated.sub.stripeSubscriptionId,
            },
            invoiceNumber: updated.invoiceNumber,
        });
    }
    catch (err) {
        next(err);
    }
}
async function handleBillingWebhook(req, res, next) {
    try {
        const rawBody = req.rawBody;
        if (!rawBody) {
            res.status(400).json({
                error: { code: "MISSING_RAW_BODY", message: "Raw request body is required for signature verification." },
            });
            return;
        }
        const signature = req.header("x-billing-signature");
        const result = await (0, billingWebhook_1.processBillingWebhook)(rawBody, signature);
        // Return 200 for both processed and duplicate events so providers don't retry endlessly.
        res.status(200).json(result);
    }
    catch (err) {
        next(err);
    }
}
async function createStripeCheckout(req, res, next) {
    try {
        const ws = req.workspace;
        const { plan } = req.body;
        const session = await (0, stripeService_1.createCheckoutSession)({
            workspaceId: ws.id,
            workspaceSlug: ws.slug,
            plan,
            customerEmail: req.auth.email,
        });
        res.status(200).json({ ...session, stripeConfigured: (0, stripeService_1.isStripeConfigured)() });
    }
    catch (err) {
        next(err);
    }
}
async function createStripePortal(req, res, next) {
    try {
        const ws = req.workspace;
        const sub = await prisma_1.prisma.subscription.findUnique({
            where: { workspaceId: ws.id },
            select: { stripeCustomerId: true },
        });
        const session = await (0, stripeService_1.createCustomerPortalSession)({
            stripeCustomerId: sub?.stripeCustomerId ?? null,
            workspaceSlug: ws.slug,
        });
        res.status(200).json({ ...session, stripeConfigured: (0, stripeService_1.isStripeConfigured)() });
    }
    catch (err) {
        next(err);
    }
}
async function handleStripeWebhook(req, res, next) {
    try {
        const rawBody = req.rawBody;
        if (!rawBody) {
            res.status(400).json({ error: { code: "MISSING_RAW_BODY", message: "Raw body required" } });
            return;
        }
        (0, stripeService_1.verifyStripeSignature)(rawBody, req.header("stripe-signature"));
        const event = JSON.parse(rawBody.toString("utf8"));
        const existing = await prisma_1.prisma.billingWebhookEvent.findUnique({
            where: { eventId: event.id },
        });
        if (existing) {
            res.status(200).json({ status: "duplicate", eventId: event.id });
            return;
        }
        const meta = event.data?.object?.metadata;
        const workspaceId = meta?.workspaceId;
        const plan = meta?.plan;
        const { periodStart, periodEnd } = (0, quotaService_1.getCurrentPeriodWindow)();
        await prisma_1.prisma.$transaction(async (tx) => {
            await tx.billingWebhookEvent.create({
                data: {
                    eventId: event.id,
                    eventType: event.type,
                    payload: event,
                },
            });
            if (workspaceId && plan) {
                const mappedStatus = event.type === "invoice.payment_failed"
                    ? "PAST_DUE"
                    : event.type === "customer.subscription.deleted"
                        ? "CANCELLED"
                        : "ACTIVE";
                await tx.subscription.upsert({
                    where: { workspaceId },
                    update: {
                        plan,
                        status: mappedStatus,
                        currentPeriodStart: periodStart,
                        currentPeriodEnd: periodEnd,
                        gracePeriodEndsAt: mappedStatus === "PAST_DUE"
                            ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                            : null,
                    },
                    create: {
                        workspaceId,
                        plan,
                        status: mappedStatus,
                        currentPeriodStart: periodStart,
                        currentPeriodEnd: periodEnd,
                    },
                });
                await (0, quotaService_1.syncPlanLimitsOnUsageRecords)(workspaceId, plan, tx);
            }
        });
        res.status(200).json({ status: "processed", eventId: event.id });
    }
    catch (err) {
        next(err);
    }
}
//# sourceMappingURL=billingController.js.map