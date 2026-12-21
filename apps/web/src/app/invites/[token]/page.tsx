"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Layers, Loader2, MailCheck } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";

interface InviteInfo {
  email: string;
  role: string;
  status: string;
  workspaceName: string;
  workspaceSlug: string;
  invitedByName: string;
  expiresAt: string;
}

export default function AcceptInvitePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    apiFetch<{ invitation: InviteInfo }>(`/invitations/${params.token}`)
      .then((res) => setInvite(res.invitation))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Invalid invitation"))
      .finally(() => setLoading(false));
  }, [params.token]);

  async function handleAccept(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch("/invitations/accept", {
        method: "POST",
        body: JSON.stringify({
          token: params.token,
          ...(name ? { name } : {}),
          ...(password ? { password } : {}),
        }),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not accept invitation.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Layers className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-xl font-semibold text-slate-900">
            Workspace Invitation
          </h1>
        </div>

        {loading && (
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        {done && (
          <div className="space-y-3 text-center">
            <MailCheck className="mx-auto h-10 w-10 text-emerald-600" />
            <p className="text-sm font-medium text-slate-900">
              Invitation accepted! You can now sign in to access the workspace.
            </p>
            <button
              onClick={() => router.push("/login")}
              className="w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              Go to Sign In
            </button>
          </div>
        )}

        {!loading && !done && invite && (
          <form onSubmit={handleAccept} className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
              <p>
                <strong>{invite.invitedByName}</strong> invited{" "}
                <strong>{invite.email}</strong> to join{" "}
                <strong>{invite.workspaceName}</strong> as{" "}
                <code className="rounded bg-white px-1.5 py-0.5 text-xs border border-slate-200">
                  {invite.role}
                </code>
                .
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Status: {invite.status} • Expires{" "}
                {new Date(invite.expiresAt).toLocaleDateString()}
              </p>
            </div>

            {invite.status === "PENDING" ? (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Full Name (required for new accounts)
                  </label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Password (required for new accounts)
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Accept Invitation
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="block rounded-lg border border-slate-200 px-4 py-2 text-center text-sm font-medium text-slate-700"
              >
                Back to Sign In
              </Link>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
