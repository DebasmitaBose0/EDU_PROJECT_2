import type { Plan } from "@saas/shared";
export declare function isStripeConfigured(): boolean;
/**
 * Creates a real Stripe Checkout Session via Stripe REST API when STRIPE_SECRET_KEY
 * and price IDs are configured. Falls back cleanly to local demo mode otherwise.
 */
export declare function createCheckoutSession(params: {
    workspaceId: string;
    workspaceSlug: string;
    plan: Plan;
    customerEmail: string;
}): Promise<{
    mode: "stripe" | "demo";
    checkoutUrl: string;
}>;
/**
 * Creates a Stripe Customer Portal Session for self-serve invoice & payment management.
 */
export declare function createCustomerPortalSession(params: {
    stripeCustomerId: string | null;
    workspaceSlug: string;
}): Promise<{
    mode: "stripe" | "demo";
    portalUrl: string;
}>;
/**
 * Verifies Stripe's `Stripe-Signature` header (`t=<ts>,v1=<hmac>`) against rawBody.
 */
export declare function verifyStripeSignature(rawBody: Buffer, signatureHeader: string | undefined): void;
