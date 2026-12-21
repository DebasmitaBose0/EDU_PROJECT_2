"use client";

import Link from "next/link";
import type { AnalyticsDTO } from "@saas/shared";
import { Activity, BarChart3, CheckCircle2, Gauge, Lock } from "lucide-react";

export function AnalyticsClient({ data }: { data: AnalyticsDTO }) {
  const maxAi = Math.max(1, ...data.series.map((s) => s.aiRequests));
  const maxApi = Math.max(1, ...data.series.map((s) => s.apiCalls));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Analytics & Feature Flags
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Usage trends, per-tier API rate limits, and feature entitlements for{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
              {data.workspaceSlug}
            </code>
            .
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-800">
          <Gauge className="h-4 w-4" />
          Rate Limit: {data.rateLimitPerMinute} req/min ({data.plan})
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Projects", value: data.totals.projects },
          { label: "Active Members", value: data.totals.members },
          { label: "Pending Invites", value: data.totals.pendingInvites },
          { label: "Paid Invoices", value: data.totals.invoicesPaid },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* 7-Day Usage Bar Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-brand-600" />
            <h2 className="text-base font-semibold text-slate-900">
              AI Requests (Last 7 Days)
            </h2>
          </div>
          <div className="flex h-44 items-end gap-2">
            {data.series.map((point) => {
              const pct = Math.max(4, Math.round((point.aiRequests / maxAi) * 100));
              return (
                <div key={point.date} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-[10px] font-medium text-slate-500">
                    {point.aiRequests}
                  </span>
                  <div className="flex h-32 w-full items-end rounded-md bg-slate-100 p-0.5">
                    <div
                      className="w-full rounded bg-brand-600 transition-all"
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {point.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">
              API Calls (Last 7 Days)
            </h2>
          </div>
          <div className="flex h-44 items-end gap-2">
            {data.series.map((point) => {
              const pct = Math.max(4, Math.round((point.apiCalls / maxApi) * 100));
              return (
                <div key={point.date} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-[10px] font-medium text-slate-500">
                    {point.apiCalls}
                  </span>
                  <div className="flex h-32 w-full items-end rounded-md bg-slate-100 p-0.5">
                    <div
                      className="w-full rounded bg-emerald-500 transition-all"
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {point.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Feature Flags Matrix */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Feature Flags by Tier
            </h2>
            <p className="text-xs text-slate-500">
              Automatically enforced by backend middleware and UI entitlements for your{" "}
              <strong>{data.plan}</strong> plan.
            </p>
          </div>
          <Link
            href={`/${data.workspaceSlug}/settings/billing`}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Upgrade to unlock more
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {data.featureFlags.map((flag) => (
            <div
              key={flag.key}
              className={`rounded-xl border p-3.5 ${
                flag.enabled
                  ? "border-emerald-200 bg-emerald-50/40"
                  : "border-slate-200 bg-slate-50/70"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-slate-900">{flag.label}</p>
                {flag.enabled ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">{flag.description}</p>
              <div className="mt-2.5 flex items-center justify-between text-[10px] font-semibold uppercase">
                <span className={flag.enabled ? "text-emerald-700" : "text-slate-400"}>
                  {flag.enabled ? "Enabled" : "Locked"}
                </span>
                <span className="rounded bg-white px-1.5 py-0.5 text-slate-600 border border-slate-200">
                  {flag.minPlan}+
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Audit Activity Breakdown */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-base font-semibold text-slate-900">
          Audit Event Breakdown
        </h2>
        {data.auditBreakdown.length === 0 ? (
          <p className="text-sm text-slate-400">No audit events recorded yet.</p>
        ) : (
          <div className="space-y-2.5">
            {data.auditBreakdown.map((item) => (
              <div key={item.action} className="flex items-center justify-between text-sm">
                <code className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-800">
                  {item.action}
                </code>
                <span className="font-semibold text-slate-700">{item.count}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
