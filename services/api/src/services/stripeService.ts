import crypto from "crypto";
import type { Plan } from "@saas/shared";
import { AppError } from "../lib/errors";

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "";
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || "";
const APP_URL = process.env.APP_URL || "http://localhost:3001";

const STRIPE_PRICE_MAP: Partial<Record<Plan, string>> = {
  PRO: process.env.STRIPE_PRICE_PRO || "",
  TEAM: process.env.STRIPE_PRICE_TEAM || "",
};

export function isStripeConfigured(): boolean {
  return Boolean(STRIPE_SECRET_KEY && STRIPE_PRICE_MAP.PRO && STRIPE_PRICE_MAP.TEAM);
}

/**
 * Creates a real Stripe Checkout Session via Stripe REST API when STRIPE_SECRET_KEY
 * and price IDs are configured. Falls back cleanly to local demo mode otherwise.
 */
export async function createCheckoutSession(params: {
  workspaceId: string;
  workspaceSlug: string;
  plan: Plan;
  customerEmail: string;
}): Promise<{ mode: "stripe" | "demo"; checkoutUrl: string }> {
  const priceId = STRIPE_PRICE_MAP[params.plan];
  if (!STRIPE_SECRET_KEY || !priceId) {
    return {
      mode: "demo",
      checkoutUrl: `${APP_URL}/${params.workspaceSlug}/settings/billing?demoCheckout=${params.plan}`,
    };
  }

  const body = new URLSearchParams({
    mode: "subscription",
    "line_items[0][price]": priceId,
    "line_items[0][quantity]": "1",
    customer_email: params.customerEmail,
    success_url: `${APP_URL}/${params.workspaceSlug}/settings/billing?checkout=success`,
    cancel_url: `${APP_URL}/${params.workspaceSlug}/settings/billing?checkout=cancelled`,
    "metadata[workspaceId]": params.workspaceId,
    "metadata[plan]": params.plan,
  });

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  const data = (await res.json()) as { url?: string; error?: { message?: string } };
  if (!res.ok || !data.url) {
    throw AppError.badRequest(
      data.error?.message ?? "Failed to create Stripe Checkout session",
      undefined,
      "STRIPE_CHECKOUT_ERROR"
    );
  }

  return { mode: "stripe", checkoutUrl: data.url };
}

/**
 * Creates a Stripe Customer Portal Session for self-serve invoice & payment management.
 */
export async function createCustomerPortalSession(params: {
  stripeCustomerId: string | null;
  workspaceSlug: string;
}): Promise<{ mode: "stripe" | "demo"; portalUrl: string }> {
  if (!STRIPE_SECRET_KEY || !params.stripeCustomerId || params.stripeCustomerId.startsWith("cus_demo_")) {
    return {
      mode: "demo",
      portalUrl: `${APP_URL}/${params.workspaceSlug}/settings/billing?portal=demo`,
    };
  }

  const body = new URLSearchParams({
    customer: params.stripeCustomerId,
    return_url: `${APP_URL}/${params.workspaceSlug}/settings/billing`,
  });

  const res = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  const data = (await res.json()) as { url?: string; error?: { message?: string } };
  if (!res.ok || !data.url) {
    throw AppError.badRequest(
      data.error?.message ?? "Failed to create Stripe Customer Portal session",
      undefined,
      "STRIPE_PORTAL_ERROR"
    );
  }

  return { mode: "stripe", portalUrl: data.url };
}

/**
 * Verifies Stripe's `Stripe-Signature` header (`t=<ts>,v1=<hmac>`) against rawBody.
 */
export function verifyStripeSignature(rawBody: Buffer, signatureHeader: string | undefined): void {
  if (!STRIPE_WEBHOOK_SECRET) {
    throw AppError.unauthorized("STRIPE_WEBHOOK_SECRET is not configured", "STRIPE_NOT_CONFIGURED");
  }
  if (!signatureHeader) {
    throw AppError.unauthorized("Missing Stripe-Signature header", "STRIPE_SIGNATURE_MISSING");
  }

  const parts = Object.fromEntries(
    signatureHeader.split(",").map((segment) => {
      const [k, v] = segment.trim().split("=");
      return [k, v];
    })
  );
  const ts = parts["t"];
  const sig = parts["v1"];
  if (!ts || !sig) {
    throw AppError.unauthorized("Invalid Stripe-Signature format", "STRIPE_SIGNATURE_INVALID");
  }

  const expected = crypto
    .createHmac("sha256", STRIPE_WEBHOOK_SECRET)
    .update(`${ts}.${rawBody.toString("utf8")}`, "utf8")
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "hex");
  const receivedBuf = Buffer.from(sig, "hex");
  if (
    expectedBuf.length !== receivedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, receivedBuf)
  ) {
    throw AppError.unauthorized("Stripe signature verification failed", "STRIPE_SIGNATURE_MISMATCH");
  }
}
