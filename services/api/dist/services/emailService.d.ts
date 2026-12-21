export interface EmailMessage {
    to: string;
    subject: string;
    html: string;
    text: string;
}
/**
 * Provider-agnostic transactional email sender.
 * Uses Resend HTTP API when RESEND_API_KEY is configured; otherwise logs a clean
 * preview to the server console so local development and demos work offline.
 */
export declare function sendEmail(message: EmailMessage): Promise<{
    delivered: boolean;
    mode: "resend" | "console";
}>;
export declare function sendWorkspaceInviteEmail(params: {
    to: string;
    workspaceName: string;
    inviterName: string;
    role: string;
    token: string;
}): Promise<{
    delivered: boolean;
    mode: "resend" | "console";
}>;
export declare function sendBillingPlanChangedEmail(params: {
    to: string;
    workspaceName: string;
    plan: string;
    invoiceNumber: string;
    amountUsd: number;
}): Promise<{
    delivered: boolean;
    mode: "resend" | "console";
}>;
