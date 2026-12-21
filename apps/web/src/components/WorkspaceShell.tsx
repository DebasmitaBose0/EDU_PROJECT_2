"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  isWorkspaceReadOnly,
  type UserDTO,
  type WorkspaceSummaryDTO,
} from "@saas/shared";
import {
  AlertTriangle,
  BarChart3,
  ChevronDown,
  CreditCard,
  Layers,
  LayoutDashboard,
  LogOut,
  Plus,
  Shield,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

const STATUS_BADGE: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  TRIALING: "bg-indigo-50 text-indigo-700 border-indigo-200",
  PAST_DUE: "bg-amber-50 text-amber-800 border-amber-200",
  CANCELLED: "bg-red-50 text-red-700 border-red-200",
};

export function WorkspaceShell({
  user,
  workspaces,
  activeWorkspace,
  children,
}: {
  user: UserDTO;
  workspaces: WorkspaceSummaryDTO[];
  activeWorkspace: WorkspaceSummaryDTO;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newWsName, setNewWsName] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const readOnly = isWorkspaceReadOnly(activeWorkspace.subscriptionStatus);

  const navItems = [
    {
      href: `/${activeWorkspace.slug}`,
      label: "Overview",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      href: `/${activeWorkspace.slug}/analytics`,
      label: "Analytics & Flags",
      icon: BarChart3,
    },
    {
      href: `/${activeWorkspace.slug}/settings/members`,
      label: "Members & Invites",
      icon: Users,
    },
    {
      href: `/${activeWorkspace.slug}/settings/billing`,
      label: "Billing & Invoices",
      icon: CreditCard,
    },
    ...(user.isSuperAdmin
      ? [
          {
            href: "/admin",
            label: "Admin Panel",
            icon: Shield,
          },
        ]
      : []),
  ];

  async function handleLogout() {
    await apiFetch("/auth/logout", { method: "POST" }).catch(() => undefined);
    router.push("/login");
    router.refresh();
  }

  async function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    if (!newWsName.trim()) return;
    setCreating(true);
    try {
      const res = await apiFetch<{ workspace: WorkspaceSummaryDTO }>("/workspaces", {
        method: "POST",
        body: JSON.stringify({ name: newWsName.trim() }),
      });
      setNewWsName("");
      setShowCreate(false);
      setSwitcherOpen(false);
      router.push(`/${res.workspace.slug}`);
      router.refresh();
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <Layers className="h-4 w-4" />
          </div>
          <span className="text-base font-semibold tracking-tight text-slate-900">
            PulseStack
          </span>
          <span className="ml-auto rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
            {activeWorkspace.plan}
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Topbar with Workspace Switcher */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="relative">
            <button
              onClick={() => setSwitcherOpen((o) => !o)}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-900 hover:bg-slate-100"
            >
              <span className="truncate max-w-[180px]">{activeWorkspace.name}</span>
              <span
                className={`hidden sm:inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  STATUS_BADGE[activeWorkspace.subscriptionStatus] ?? ""
                }`}
              >
                {activeWorkspace.subscriptionStatus}
              </span>
              <ChevronDown className="h-4 w-4 text-slate-400" />
            </button>

            {switcherOpen && (
              <div className="absolute left-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Switch Workspace
                </p>
                <div className="space-y-1">
                  {workspaces.map((ws) => (
                    <Link
                      key={ws.id}
                      href={`/${ws.slug}`}
                      onClick={() => setSwitcherOpen(false)}
                      className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm ${
                        ws.slug === activeWorkspace.slug
                          ? "bg-brand-50 text-brand-700 font-medium"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate">{ws.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {ws.role} • {ws.plan}
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-1.5 py-0.5 text-[10px] font-medium ${
                          STATUS_BADGE[ws.subscriptionStatus] ?? ""
                        }`}
                      >
                        {ws.subscriptionStatus}
                      </span>
                    </Link>
                  ))}
                </div>

                <div className="mt-2 border-t border-slate-100 pt-2">
                  {!showCreate ? (
                    <button
                      onClick={() => setShowCreate(true)}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-brand-600 hover:bg-brand-50"
                    >
                      <Plus className="h-4 w-4" />
                      New workspace
                    </button>
                  ) : (
                    <form onSubmit={handleCreateWorkspace} className="space-y-2 p-1">
                      <input
                        value={newWsName}
                        onChange={(e) => setNewWsName(e.target.value)}
                        placeholder="Workspace name"
                        className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
                        required
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={creating}
                          className="flex-1 rounded-md bg-brand-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
                        >
                          {creating ? "Creating..." : "Create"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowCreate(false)}
                          className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
              Role: {activeWorkspace.role}
            </span>
          </div>
        </header>

        {/* Read-only / Grace-Period Banner */}
        {readOnly && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-6 py-3 text-sm text-amber-900">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>Subscription {activeWorkspace.subscriptionStatus}:</strong>{" "}
                This workspace is in read-only grace mode. Write actions and metered API calls are paused until billing is resolved.
              </span>
            </div>
            <Link
              href={`/${activeWorkspace.slug}/settings/billing`}
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Update Billing
            </Link>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
