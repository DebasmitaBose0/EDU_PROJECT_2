/**
 * Expected signature header format:
 *   x-billing-signature: t=<unix-seconds>,v1=<hmac-sha256-hex>
 * Signed payload: `${timestamp}.${rawBody}`
 */
export declare function verifyWebhookSignature(rawBody: Buffer, signatureHeader: string | undefined): void;
export declare function processBillingWebhook(rawBody: Buffer, signatureHeader: string | undefined): Promise<{
    status: "processed" | "duplicate";
    eventId: string;
}>;
/**
 * Helper to sign a webhook payload (useful in tests and local curl scripts).
 */
export declare function signBillingWebhookPayload(rawPayload: string, timestamp?: number): string;
