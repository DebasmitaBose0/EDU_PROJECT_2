"use client";

import { useState, type FormEvent } from "react";
import {
  canManageRole,
  createInvitationSchema,
  ROLES,
  type InvitationDTO,
  type MemberDTO,
  type Role,
} from "@saas/shared";
import { Copy, Loader2, Mail, Trash2, UserPlus } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";

export function MembersClient({
  workspaceSlug,
  currentRole,
  currentUserId,
  initialMembers,
  initialInvitations,
}: {
  workspaceSlug: string;
  currentRole: Role;
  currentUserId: string;
  initialMembers: MemberDTO[];
  initialInvitations: InvitationDTO[];
}) {
  const [members, setMembers] = useState<MemberDTO[]>(initialMembers);
  const [invitations, setInvitations] = useState<InvitationDTO[]>(initialInvitations);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("MEMBER");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const canInvite = currentRole === "OWNER" || currentRole === "ADMIN";

  async function reloadAll() {
    const [mRes, iRes] = await Promise.all([
      apiFetch<{ members: MemberDTO[] }>(`/workspaces/${workspaceSlug}/members`),
      apiFetch<{ invitations: InvitationDTO[] }>(`/workspaces/${workspaceSlug}/invitations`),
    ]);
    setMembers(mRes.members);
    setInvitations(iRes.invitations);
  }

  async function handleInvite(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const parsed = createInvitationSchema.safeParse({ email, role });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid invite details.");
      return;
    }

    setLoading(true);
    try {
      await apiFetch(`/workspaces/${workspaceSlug}/invitations`, {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      setEmail("");
      setRole("MEMBER");
      setSuccess("Invitation created & email preview logged.");
      await reloadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to send invitation.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRevokeInvite(invitationId: string) {
    setError(null);
    try {
      await apiFetch(`/workspaces/${workspaceSlug}/invitations/${invitationId}`, {
        method: "DELETE",
      });
      setSuccess("Invitation revoked.");
      await reloadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not revoke invitation.");
    }
  }

  function handleCopyLink(token: string) {
    const url = `${window.location.origin}/invites/${token}`;
    navigator.clipboard?.writeText(url).catch(() => undefined);
    setSuccess(`Copied invite link: ${url}`);
  }

  async function handleRoleChange(memberId: string, nextRole: Role) {
    setError(null);
    setSuccess(null);
    try {
      await apiFetch(`/workspaces/${workspaceSlug}/members/${memberId}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role: nextRole }),
      });
      setSuccess("Role updated.");
      await reloadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update role.");
    }
  }

  async function handleRemove(memberId: string) {
    setError(null);
    setSuccess(null);
    try {
      await apiFetch(`/workspaces/${workspaceSlug}/members/${memberId}`, {
        method: "DELETE",
      });
      setSuccess("Member removed.");
      await reloadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not remove member.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Members & RBAC
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage workspace access across <code>OWNER</code>, <code>ADMIN</code>, and <code>MEMBER</code> roles. Your role: <strong>{currentRole}</strong>.
        </p>
      </div>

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

      {canInvite ? (
        <form
          onSubmit={handleInvite}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
            <UserPlus className="h-4 w-4 text-brand-600" />
            Invite Member
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="colleague@company.com"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none sm:col-span-2"
              required
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            >
              {ROLES.filter((r) => canManageRole(currentRole, r)).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Add Member
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-600">
          You have read-only member visibility. Contact an <strong>OWNER</strong> or <strong>ADMIN</strong> to invite or modify roles.
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Member</th>
              <th className="px-5 py-3 font-medium">Role</th>
              <th className="px-5 py-3 font-medium">Joined</th>
              <th className="px-5 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((member) => {
              const manageable = canManageRole(currentRole, member.role);
              return (
                <tr key={member.id}>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-900">
                      {member.name}
                      {member.userId === currentUserId && (
                        <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                          You
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">{member.email}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    {manageable ? (
                      <select
                        value={member.role}
                        onChange={(e) =>
                          handleRoleChange(member.id, e.target.value as Role)
                        }
                        className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700"
                      >
                        {ROLES.filter((r) => canManageRole(currentRole, r)).map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                        {member.role}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">
                    {new Date(member.joinedAt).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {manageable && (
                      <button
                        onClick={() => handleRemove(member.id)}
                        className="inline-flex items-center gap-1 rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="Remove member"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {/* Pending & Historical Invitations */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs font-semibold uppercase text-slate-600">
          <Mail className="h-4 w-4 text-brand-600" />
          Tokenized Invitations
        </div>
        {invitations.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-400">
            No invitations sent yet.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <tbody className="divide-y divide-slate-100">
              {invitations.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-5 py-3">
                    <p className="font-medium text-slate-900">{inv.email}</p>
                    <p className="text-xs text-slate-400">
                      Invited by {inv.invitedByName} • Expires{" "}
                      {new Date(inv.expiresAt).toLocaleDateString()}
                    </p>
                  </td>
                  <td className="px-5 py-3">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {inv.role}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        inv.status === "PENDING"
                          ? "bg-amber-50 text-amber-800"
                          : inv.status === "ACCEPTED"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right space-x-2">
                    {inv.status === "PENDING" && (
                      <>
                        <button
                          onClick={() => handleCopyLink(inv.token)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
                        >
                          <Copy className="h-3 w-3" />
                          Copy link
                        </button>
                        {canInvite && (
                          <button
                            onClick={() => handleRevokeInvite(inv.id)}
                            className="inline-flex items-center rounded-md border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                          >
                            Revoke
                          </button>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
