"use client";

import Link from "next/link";
import type { AdminOverviewDTO } from "@saas/shared";
import { ArrowLeft, Building2, DollarSign, Shield, Users, Webhook } from "lucide-react";

export function AdminClient({
  data,
  backHref,
}: {
  data: AdminOverviewDTO;
  backHref: string;
}) {
  const totalRevenueUsd = (data.totals.totalInvoicesRevenueCents / 100).toFixed(2);

  return (
    <div className="min-h-screen bg-slate-50 p-6 sm:p-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                Platform Admin Panel
              </h1>
              <p className="text-sm text-slate-500">
                Cross-tenant SaaS operations, revenue, and webhook reliability monitor
              </p>
            </div>
          </div>
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Workspace
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Estimated MRR</span>
              <DollarSign className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              ${data.totals.estimatedMrrUsd}/mo
            </p>
            <p className="mt-1 text-xs text-slate-400">
              ${totalRevenueUsd} collected across paid invoices
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Workspaces</span>
              <Building2 className="h-4 w-4 text-brand-600" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {data.totals.workspaces}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {data.totals.activeSubscriptions} active • {data.totals.pastDueSubscriptions} past due
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Users</span>
              <Users className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {data.totals.users}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Across all tenant organizations
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Metered Usage</span>
              <Webhook className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {data.totals.totalAiRequests.toLocaleString()} AI
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {data.totals.totalApiCalls.toLocaleString()} API calls total
            </p>
          </div>
        </div>

        {/* Plan Distribution */}
        <div className="grid gap-6 lg:grid-cols-3">
          {data.planDistribution.map((entry) => (
            <div
              key={entry.plan}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-semibold uppercase text-slate-400">
                  {entry.plan} Tier
                </p>
                <p className="mt-1 text-xl font-semibold text-slate-900">
                  {entry.count} workspace(s)
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                {data.totals.workspaces > 0
                  ? Math.round((entry.count / data.totals.workspaces) * 100)
                  : 0}
                %
              </span>
            </div>
          ))}
        </div>

        {/* Workspaces Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-base font-semibold text-slate-900">All Tenants</h2>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Workspace</th>
                <th className="px-5 py-3 font-medium">Plan</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Members</th>
                <th className="px-5 py-3 font-medium">Projects</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.workspaces.map((ws) => (
                <tr key={ws.id}>
                  <td className="px-5 py-3">
                    <p className="font-medium text-slate-900">{ws.name}</p>
                    <p className="text-xs text-slate-400">{ws.slug}</p>
                  </td>
                  <td className="px-5 py-3 font-medium text-slate-700">{ws.plan}</td>
                  <td className="px-5 py-3">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {ws.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{ws.memberCount}</td>
                  <td className="px-5 py-3 text-slate-600">{ws.projectCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Webhook Events */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-base font-semibold text-slate-900">
              Recent Idempotent Webhook Events
            </h2>
          </div>
          {data.recentWebhooks.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-400">
              No webhook events processed yet.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Event ID</th>
                  <th className="px-5 py-2.5 font-medium">Type</th>
                  <th className="px-5 py-2.5 text-right font-medium">Processed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentWebhooks.map((wh) => (
                  <tr key={wh.id}>
                    <td className="px-5 py-2.5 font-mono text-xs">{wh.eventId}</td>
                    <td className="px-5 py-2.5 text-xs">{wh.eventType}</td>
                    <td className="px-5 py-2.5 text-right text-xs text-slate-400">
                      {new Date(wh.processedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
