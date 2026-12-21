"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  aiRequestSchema,
  createProjectSchema,
  type DashboardDTO,
} from "@saas/shared";
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  FolderKanban,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";

export function DashboardClient({
  initialData,
}: {
  initialData: DashboardDTO;
}) {
  const [data, setData] = useState<DashboardDTO>(initialData);
  const [prompt, setPrompt] = useState("Summarize last week's churn signals");
  const [units, setUnits] = useState(1);
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [aiError, setAiError] = useState<{ message: string; isQuota?: boolean } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [projectName, setProjectName] = useState("");
  const [projectDesc, setProjectDesc] = useState("");
  const [projectError, setProjectError] = useState<string | null>(null);
  const [projectLoading, setProjectLoading] = useState(false);

  const slug = data.workspace.slug;
  const canDeleteProject =
    data.workspace.role === "OWNER" || data.workspace.role === "ADMIN";

  async function refreshDashboard() {
    const fresh = await apiFetch<DashboardDTO>(`/workspaces/${slug}/dashboard`);
    setData(fresh);
  }

  async function handleAiRequest(e: FormEvent) {
    e.preventDefault();
    setAiResult(null);
    setAiError(null);

    const parsed = aiRequestSchema.safeParse({ prompt, units });
    if (!parsed.success) {
      setAiError({ message: parsed.error.issues[0]?.message ?? "Invalid prompt" });
      return;
    }

    setAiLoading(true);
    try {
      const res = await apiFetch<{ output: string }>(
        `/workspaces/${slug}/usage/ai-request`,
        {
          method: "POST",
          body: JSON.stringify(parsed.data),
        }
      );
      setAiResult(res.output);
      await refreshDashboard();
    } catch (err) {
      if (err instanceof ApiError) {
        setAiError({
          message: err.message,
          isQuota: err.status === 429 || err.code === "QUOTA_EXCEEDED",
        });
      } else {
        setAiError({ message: "Failed to run AI request." });
      }
    } finally {
      setAiLoading(false);
    }
  }

  async function handleCreateProject(e: FormEvent) {
    e.preventDefault();
    setProjectError(null);

    const parsed = createProjectSchema.safeParse({
      name: projectName,
      description: projectDesc || undefined,
    });
    if (!parsed.success) {
      setProjectError(parsed.error.issues[0]?.message ?? "Invalid project details");
      return;
    }

    setProjectLoading(true);
    try {
      await apiFetch(`/workspaces/${slug}/projects`, {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      setProjectName("");
      setProjectDesc("");
      await refreshDashboard();
    } catch (err) {
      setProjectError(
        err instanceof ApiError ? err.message : "Could not create project."
      );
    } finally {
      setProjectLoading(false);
    }
  }

  async function handleDeleteProject(projectId: string) {
    try {
      await apiFetch(`/workspaces/${slug}/projects/${projectId}`, {
        method: "DELETE",
      });
      await refreshDashboard();
    } catch (err) {
      setProjectError(err instanceof ApiError ? err.message : "Could not delete project.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {data.workspace.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Workspace slug: <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{slug}</code> • Plan:{" "}
            <strong className="text-slate-700">{data.billing.plan}</strong> ({data.billing.status})
          </p>
        </div>
        <Link
          href={`/${slug}/settings/billing`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
        >
          Manage plan
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Usage Meters */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {data.usage.map((meter) => {
          const isHigh = meter.percentage >= 90;
          const isMedium = meter.percentage >= 70 && !isHigh;
          return (
            <div
              key={meter.metric}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>{meter.label}</span>
                <span
                  className={
                    isHigh
                      ? "text-red-600 font-semibold"
                      : isMedium
                        ? "text-amber-600 font-semibold"
                        : "text-slate-500"
                  }
                >
                  {meter.percentage}%
                </span>
              </div>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                {meter.used.toLocaleString()}
                <span className="ml-1 text-sm font-normal text-slate-400">
                  / {meter.limit.toLocaleString()}
                </span>
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    isHigh
                      ? "bg-red-500"
                      : isMedium
                        ? "bg-amber-500"
                        : "bg-brand-600"
                  }`}
                  style={{ width: `${meter.percentage}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-400">
                {meter.remaining.toLocaleString()} remaining this period
              </p>
            </div>
          );
        })}
      </section>

      {/* Metered AI Request Tester + Create Project */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Metered AI Request (Quota Demo)
            </h2>
          </div>
          <p className="mb-4 text-xs text-slate-500">
            Atomically consumes <code>AI_REQUESTS</code> and <code>API_CALLS</code>. Returns HTTP <code>429</code> with an upgrade prompt when exhausted.
          </p>

          <form onSubmit={handleAiRequest} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Prompt
              </label>
              <input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                required
              />
            </div>
            <div className="flex items-end gap-3">
              <div className="w-28">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Units
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={units}
                  onChange={(e) => setUnits(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={aiLoading}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {aiLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Run AI Action
              </button>
            </div>
          </form>

          {aiResult && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              {aiResult}
            </div>
          )}

          {aiError && (
            <div className="mt-4 flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{aiError.message}</span>
              </div>
              {aiError.isQuota && (
                <Link
                  href={`/${slug}/settings/billing`}
                  className="self-start rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700"
                >
                  Upgrade Plan
                </Link>
              )}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-brand-600" />
            <h2 className="text-base font-semibold text-slate-900">Projects</h2>
          </div>

          <form onSubmit={handleCreateProject} className="mb-4 flex gap-2">
            <input
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="New project name..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              required
            />
            <button
              type="submit"
              disabled={projectLoading}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </form>

          {projectError && (
            <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {projectError}
            </div>
          )}

          {data.projects.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">
              No projects yet. Create your first project above.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.projects.map((project) => (
                <li
                  key={project.id}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{project.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      Created by {project.createdByName}
                    </p>
                  </div>
                  {canDeleteProject && (
                    <button
                      onClick={() => handleDeleteProject(project.id)}
                      title="Delete project"
                      className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Audit / Activity Log */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Activity className="h-4 w-4 text-brand-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Recent Audit & Activity Log
          </h2>
        </div>

        {data.recentAuditLogs.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No activity recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-xs uppercase text-slate-400">
                <tr>
                  <th className="py-2 pr-4 font-medium">Action</th>
                  <th className="py-2 pr-4 font-medium">Actor</th>
                  <th className="py-2 pr-4 font-medium">Target</th>
                  <th className="py-2 font-medium text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentAuditLogs.map((log) => (
                  <tr key={log.id} className="text-slate-700">
                    <td className="py-2.5 pr-4">
                      <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-800">
                        {log.action}
                      </code>
                    </td>
                    <td className="py-2.5 pr-4 text-xs">
                      <span className="font-medium text-slate-900">{log.actorName}</span>{" "}
                      <span className="text-slate-400">({log.actorEmail})</span>
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-500">
                      {log.targetType}
                    </td>
                    <td className="py-2.5 text-right text-xs text-slate-400">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
