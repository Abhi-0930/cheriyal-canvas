"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2, ScrollText, UserPlus } from "lucide-react";
import { useAdminSession } from "@/components/AdminShell";
import { ApiError } from "@/lib/api";
import { createAdminAccount } from "@/lib/admin-api";

export default function SettingsAdminsPage() {
  const { admin } = useAdminSession();

  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [createStatus, setCreateStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleCreateAdmin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreateStatus(null);
    setCreatingAdmin(true);
    try {
      const created = await createAdminAccount(newAdminEmail, newAdminPassword);
      setCreateStatus({
        type: "success",
        text: `Created admin ${created.email} (recorded in audit_logs).`,
      });
      setNewAdminEmail("");
      setNewAdminPassword("");
    } catch (err) {
      setCreateStatus({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to create admin",
      });
    } finally {
      setCreatingAdmin(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-7">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-crimson-soft text-crimson">
            <UserPlus className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="font-heading text-lg font-bold text-ink">
              Onboard New Admin
            </h2>
            <p className="text-xs text-muted">
              Action will be audited under{" "}
              <code className="font-mono">{admin.email}</code>
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateAdmin} className="mt-5 space-y-4">
          {createStatus && (
            <div
              className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                createStatus.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-rose-200 bg-rose-50 text-rose-900"
              }`}
            >
              {createStatus.type === "success" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{createStatus.text}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="new-admin-email"
              className="block text-xs font-semibold text-ink uppercase"
            >
              New Admin Email
            </label>
            <input
              id="new-admin-email"
              type="email"
              required
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="curator@cheriyalcanvas.com"
              className="mt-1.5 w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-crimson focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-admin-password"
              className="block text-xs font-semibold text-ink uppercase"
            >
              Initial Password (12+ chars)
            </label>
            <input
              id="new-admin-password"
              type="password"
              required
              minLength={12}
              maxLength={128}
              value={newAdminPassword}
              onChange={(e) => setNewAdminPassword(e.target.value)}
              placeholder="Strong passphrase (min 12 chars)"
              className="mt-1.5 w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-crimson focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={creatingAdmin}
            className="rounded-xl bg-crimson px-5 py-2.5 text-xs font-semibold text-surface transition hover:bg-crimson-dark disabled:opacity-60"
          >
            {creatingAdmin ? "Creating admin..." : "Create Admin Account"}
          </button>
        </form>
      </section>

      <section className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-5">
        <div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ochre-soft text-ochre">
            <ScrollText className="h-4.5 w-4.5" />
          </div>
          <h2 className="mt-4 font-heading text-lg font-bold text-ink">
            Security Audit Trail
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            Every admin creation, login attempt, token rotation, and password
            change is stored atomically in PostgreSQL.
          </p>
        </div>

        <Link
          href="/audit-logs"
          className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-crimson hover:underline"
        >
          <span>Open Audit Trail</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>
    </div>
  );
}
