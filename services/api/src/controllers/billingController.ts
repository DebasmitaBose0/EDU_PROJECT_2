import type { NextFunction, Request, Response } from "express";
import { PLAN_LIMITS, isWorkspaceReadOnly, type ChangePlanInput, type Plan, type SubscriptionStatus } from "@saas/shared";
import { recordAuditLog } from "../lib/audit";
import { prisma } from "../lib/prisma";
import { sendBillingPlanChangedEmail } from "../services/emailService";
import { getCurrentPeriodWindow, syncPlanLimitsOnUsageRecords } from "../services/quotaService";
import { processBillingWebhook } from "../services/billingWebhook";
import {
  createCheckoutSession,
  createCustomerPortalSession,
  isStripeConfigured,
  verifyStripeSignature,
} from "../services/stripeService";

export async function getBilling(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const ws = req.workspace!;
    const subscription = await prisma.subscription.findUnique({
      where: { workspaceId: ws.id },
    });

    const plan = (subscription?.plan ?? "FREE") as Plan;
    const status = (subscription?.status ?? "ACTIVE") as SubscriptionStatus;

    res.status(200).json({
      billing: {
        workspaceId: ws.id,
        plan,
        status,
        currentPeriodStart: (subscription?.currentPeriodStart ?? new Date()).toISOString(),
        currentPeriodEnd: (subscription?.currentPeriodEnd ?? new Date()).toISOString(),
        gracePeriodEndsAt: subscription?.gracePeriodEndsAt?.toISOString() ?? null,
        isReadOnly: isWorkspaceReadOnly(status),
        priceMonthlyUsd: PLAN_LIMITS[plan].priceMonthlyUsd,
        stripeCustomerId: subscription?.stripeCustomerId ?? null,
        stripeSubscriptionId: subscription?.stripeSubscriptionId ?? null,
      },
      plans: PLAN_LIMITS,
    });
  } catch (err) {
    next(err);
  }
}

export async function changePlan(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const ws = req.workspace!;
    const { plan } = req.body as ChangePlanInput;
    const { periodStart, periodEnd } = getCurrentPeriodWindow();

    const updated = await prisma.$transaction(async (tx) => {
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

      await syncPlanLimitsOnUsageRecords(ws.id, plan, tx);

      const amountUsd = PLAN_LIMITS[plan].priceMonthlyUsd;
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

      await recordAuditLog(
        {
          workspaceId: ws.id,
          actorUserId: req.auth!.userId,
          action: "billing.plan_changed",
          targetType: "subscription",
          targetId: sub.id,
          metadata: { from: prev?.plan ?? "FREE", to: plan, previousStatus: prev?.status ?? null, invoiceNumber },
        },
        tx
      );

      return { sub, invoiceNumber, amountUsd };
    });

    await sendBillingPlanChangedEmail({
      to: req.auth!.email,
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
        isReadOnly: isWorkspaceReadOnly(updated.sub.status as SubscriptionStatus),
        priceMonthlyUsd: PLAN_LIMITS[updated.sub.plan as Plan].priceMonthlyUsd,
        stripeCustomerId: updated.sub.stripeCustomerId,
        stripeSubscriptionId: updated.sub.stripeSubscriptionId,
      },
      invoiceNumber: updated.invoiceNumber,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleBillingWebhook(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawBody = req.rawBody;
    if (!rawBody) {
      res.status(400).json({
        error: { code: "MISSING_RAW_BODY", message: "Raw request body is required for signature verification." },
      });
      return;
    }

    const signature = req.header("x-billing-signature");
    const result = await processBillingWebhook(rawBody, signature);

    // Return 200 for both processed and duplicate events so providers don't retry endlessly.
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function createStripeCheckout(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const ws = req.workspace!;
    const { plan } = req.body as ChangePlanInput;
    const session = await createCheckoutSession({
      workspaceId: ws.id,
      workspaceSlug: ws.slug,
      plan,
      customerEmail: req.auth!.email,
    });
    res.status(200).json({ ...session, stripeConfigured: isStripeConfigured() });
  } catch (err) {
    next(err);
  }
}

export async function createStripePortal(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const ws = req.workspace!;
    const sub = await prisma.subscription.findUnique({
      where: { workspaceId: ws.id },
      select: { stripeCustomerId: true },
    });
    const session = await createCustomerPortalSession({
      stripeCustomerId: sub?.stripeCustomerId ?? null,
      workspaceSlug: ws.slug,
    });
    res.status(200).json({ ...session, stripeConfigured: isStripeConfigured() });
  } catch (err) {
    next(err);
  }
}

export async function handleStripeWebhook(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawBody = req.rawBody;
    if (!rawBody) {
      res.status(400).json({ error: { code: "MISSING_RAW_BODY", message: "Raw body required" } });
      return;
    }

    verifyStripeSignature(rawBody, req.header("stripe-signature"));
    const event = JSON.parse(rawBody.toString("utf8")) as {
      id: string;
      type: string;
      data?: { object?: { metadata?: { workspaceId?: string; plan?: Plan }; status?: string; customer?: string; subscription?: string } };
    };

    const existing = await prisma.billingWebhookEvent.findUnique({
      where: { eventId: event.id },
    });
    if (existing) {
      res.status(200).json({ status: "duplicate", eventId: event.id });
      return;
    }

    const meta = event.data?.object?.metadata;
    const workspaceId = meta?.workspaceId;
    const plan = meta?.plan;
    const { periodStart, periodEnd } = getCurrentPeriodWindow();

    await prisma.$transaction(async (tx) => {
      await tx.billingWebhookEvent.create({
        data: {
          eventId: event.id,
          eventType: event.type,
          payload: event as unknown as object,
        },
      });

      if (workspaceId && plan) {
        const mappedStatus: SubscriptionStatus =
          event.type === "invoice.payment_failed"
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
            gracePeriodEndsAt:
              mappedStatus === "PAST_DUE"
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
        await syncPlanLimitsOnUsageRecords(workspaceId, plan, tx);
      }
    });

    res.status(200).json({ status: "processed", eventId: event.id });
  } catch (err) {
    next(err);
  }
}
