"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  PLANS,
  type BillingStateDTO,
  type InvoiceDTO,
  type Plan,
  type PlanLimits,
  type Role,
} from "@saas/shared";
import {
  AlertTriangle,
  Check,
  CreditCard,
  ExternalLink,
  Loader2,
  Receipt,
  ShieldAlert,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";

export function BillingClient({
  workspaceSlug,
  currentRole,
  initialBilling,
  plans,
  initialInvoices,
}: {
  workspaceSlug: string;
  currentRole: Role;
  initialBilling: BillingStateDTO;
  plans: Record<Plan, PlanLimits>;
  initialInvoices: InvoiceDTO[];
}) {
  const router = useRouter();
  const [billing, setBilling] = useState<BillingStateDTO>(initialBilling);
  const [invoices, setInvoices] = useState<InvoiceDTO[]>(initialInvoices);
  const [loadingPlan, setLoadingPlan] = useState<Plan | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isOwner = currentRole === "OWNER";

  async function handleOpenPortal() {
    setError(null);
    setPortalLoading(true);
    try {
      const res = await apiFetch<{ mode: "stripe" | "demo"; portalUrl: string }>(
        `/workspaces/${workspaceSlug}/billing/portal`,
        { method: "POST" }
      );
      if (res.mode === "stripe") {
        window.location.href = res.portalUrl;
      } else {
        setSuccess(
          "Stripe Customer Portal is in demo mode (set STRIPE_SECRET_KEY to enable live Stripe Test Mode)."
        );
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not open billing portal.");
    } finally {
      setPortalLoading(false);
    }
  }

  async function handleChangePlan(plan: Plan) {
    setError(null);
    setSuccess(null);
    setLoadingPlan(plan);
    try {
      const res = await apiFetch<{ billing: BillingStateDTO; invoiceNumber?: string }>(
        `/workspaces/${workspaceSlug}/billing/plan`,
        {
          method: "POST",
          body: JSON.stringify({ plan }),
        }
      );
      setBilling(res.billing);
      const invRes = await apiFetch<{ invoices: InvoiceDTO[] }>(
        `/workspaces/${workspaceSlug}/invoices`
      );
      setInvoices(invRes.invoices);
      setSuccess(
        `Subscription updated to ${plan} (ACTIVE). Invoice ${res.invoiceNumber ?? ""} recorded and email receipt queued.`
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not change plan.");
    } finally {
      setLoadingPlan(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Billing & Subscription
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Plan limits and status are kept in sync via idempotent, HMAC-signed webhooks.
        </p>
      </div>

      {billing.isReadOnly && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">
              Workspace in Read-Only Grace Period ({billing.status})
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              {billing.gracePeriodEndsAt
                ? `Grace period ends on ${new Date(billing.gracePeriodEndsAt).toLocaleDateString()}. `
                : ""}
              Activate a plan below (OWNER role required) to restore full write access and quota limits.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {/* Current Subscription Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Current Plan</p>
              <p className="text-xl font-semibold text-slate-900">
                {plans[billing.plan].name}{" "}
                <span className="text-sm font-normal text-slate-400">
                  (${billing.priceMonthlyUsd}/mo)
                </span>
              </p>
            </div>
          </div>

          <div className="text-right text-xs text-slate-500">
            <span className="inline-flex rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 font-semibold text-slate-800">
              {billing.status}
            </span>
            <p className="mt-1">
              Period ends {new Date(billing.currentPeriodEnd).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      {!isOwner && (
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-4 py-2.5 text-xs text-slate-600">
          <ShieldAlert className="h-4 w-4 text-slate-500" />
          Only workspace <strong>OWNER</strong>s can change billing plans.
        </div>
      )}

      {/* Plan Comparison */}
      <div className="grid gap-5 md:grid-cols-3">
        {PLANS.map((planKey) => {
          const plan = plans[planKey];
          const isCurrent = billing.plan === planKey && !billing.isReadOnly;
          return (
            <div
              key={planKey}
              className={`flex flex-col rounded-2xl border bg-white p-5 shadow-sm ${
                isCurrent ? "border-brand-500 ring-1 ring-brand-500/30" : "border-slate-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900">{plan.name}</h2>
                {isCurrent && (
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                    Current
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">{plan.description}</p>
              <p className="mt-4 text-3xl font-bold text-slate-900">
                ${plan.priceMonthlyUsd}
                <span className="text-sm font-normal text-slate-400">/mo</span>
              </p>

              <ul className="mt-5 flex-1 space-y-2 text-xs text-slate-600">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    {feat}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleChangePlan(planKey)}
                disabled={!isOwner || isCurrent || loadingPlan !== null}
                className={`mt-6 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                  isCurrent
                    ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                    : "bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50"
                }`}
              >
                {loadingPlan === planKey && <Loader2 className="h-4 w-4 animate-spin" />}
                {isCurrent ? "Active Plan" : `Switch to ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Invoices History */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Receipt className="h-4 w-4 text-brand-600" />
            Billing & Invoices
          </div>
          {isOwner && (
            <button
              onClick={handleOpenPortal}
              disabled={portalLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {portalLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ExternalLink className="h-3.5 w-3.5" />
              )}
              Stripe Customer Portal
            </button>
          )}
        </div>
        {invoices.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-400">
            No invoices yet.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-2.5 font-medium">Invoice #</th>
                <th className="px-5 py-2.5 font-medium">Plan</th>
                <th className="px-5 py-2.5 font-medium">Amount</th>
                <th className="px-5 py-2.5 font-medium">Status</th>
                <th className="px-5 py-2.5 text-right font-medium">Period</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-5 py-3 font-mono text-xs text-slate-800">
                    {inv.invoiceNumber}
                  </td>
                  <td className="px-5 py-3 text-xs font-medium text-slate-700">
                    {inv.plan}
                  </td>
                  <td className="px-5 py-3 text-sm font-medium text-slate-900">
                    ${(inv.amountCents / 100).toFixed(2)}{" "}
                    <span className="text-xs uppercase text-slate-400">{inv.currency}</span>
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        inv.status === "PAID"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right text-xs text-slate-400">
                    {new Date(inv.periodStart).toLocaleDateString()} –{" "}
                    {new Date(inv.periodEnd).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Webhook Note */}
      <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 text-xs text-slate-300">
        <p className="font-semibold text-white">Idempotent Webhook Endpoints</p>
        <p className="mt-1 text-slate-400">
          <code>POST /api/webhooks/billing</code> &amp; <code>POST /api/webhooks/stripe</code> verify HMAC-SHA256 signatures against raw bodies and deduplicate events via <code>billing_webhook_events.event_id</code>.
        </p>
      </div>
    </div>
  );
}
