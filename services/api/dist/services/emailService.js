"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendEmail = sendEmail;
exports.sendWorkspaceInviteEmail = sendWorkspaceInviteEmail;
exports.sendBillingPlanChangedEmail = sendBillingPlanChangedEmail;
const RESEND_API_KEY = process.env.RESEND_API_KEY || "";
const EMAIL_FROM = process.env.EMAIL_FROM || "PulseStack <no-reply@pulsestack.dev>";
const APP_URL = process.env.APP_URL || "http://localhost:3001";
/**
 * Provider-agnostic transactional email sender.
 * Uses Resend HTTP API when RESEND_API_KEY is configured; otherwise logs a clean
 * preview to the server console so local development and demos work offline.
 */
async function sendEmail(message) {
    if (!RESEND_API_KEY) {
        console.log(`[EMAIL PREVIEW] To: ${message.to} | Subject: ${message.subject}\n  ${message.text}`);
        return { delivered: true, mode: "console" };
    }
    try {
        const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${RESEND_API_KEY}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                from: EMAIL_FROM,
                to: [message.to],
                subject: message.subject,
                html: message.html,
                text: message.text,
            }),
        });
        if (!res.ok) {
            console.error("[EMAIL ERROR]", res.status, await res.text());
            return { delivered: false, mode: "resend" };
        }
        return { delivered: true, mode: "resend" };
    }
    catch (err) {
        console.error("[EMAIL EXCEPTION]", err);
        return { delivered: false, mode: "resend" };
    }
}
async function sendWorkspaceInviteEmail(params) {
    const inviteUrl = `${APP_URL}/invites/${params.token}`;
    return sendEmail({
        to: params.to,
        subject: `You're invited to join ${params.workspaceName} on PulseStack`,
        text: `${params.inviterName} invited you to join ${params.workspaceName} as ${params.role}. Accept here: ${inviteUrl}`,
        html: `<p><strong>${params.inviterName}</strong> invited you to join <strong>${params.workspaceName}</strong> as <code>${params.role}</code>.</p><p><a href="${inviteUrl}">Accept invitation</a> (expires in 7 days)</p>`,
    });
}
async function sendBillingPlanChangedEmail(params) {
    return sendEmail({
        to: params.to,
        subject: `PulseStack receipt: ${params.workspaceName} switched to ${params.plan}`,
        text: `Your workspace ${params.workspaceName} is now on the ${params.plan} plan ($${params.amountUsd}/mo). Invoice: ${params.invoiceNumber}.`,
        html: `<p>Your workspace <strong>${params.workspaceName}</strong> is now on the <strong>${params.plan}</strong> plan ($${params.amountUsd}/mo).</p><p>Invoice: <code>${params.invoiceNumber}</code></p>`,
    });
}
//# sourceMappingURL=emailService.js.map