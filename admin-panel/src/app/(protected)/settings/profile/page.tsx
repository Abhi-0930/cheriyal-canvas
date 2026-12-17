"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Database, KeyRound, ShieldCheck } from "lucide-react";
import { useAdminSession } from "@/components/AdminShell";
import { ApiError } from "@/lib/api";
import {
  changeAdminPassword,
  getBackendHealth,
  type HealthResponse,
} from "@/lib/admin-api";

export default function SettingsProfilePage() {
  const router = useRouter();
  const { admin } = useAdminSession();

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    getBackendHealth()
      .then(setHealth)
      .catch(() => setHealth({ status: "error", database: "disconnected" }));
  }, []);

  const handleChangePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPasswordStatus(null);

    if (nextPassword !== confirmPassword) {
      setPasswordStatus({
        type: "error",
        text: "New passwords do not match.",
      });
      return;
    }

    setUpdatingPassword(true);
    try {
      const message = await changeAdminPassword(currentPassword, nextPassword);
      setPasswordStatus({ type: "success", text: message });
      setTimeout(() => {
        router.replace("/login");
      }, 900);
    } catch (err) {
      setPasswordStatus({
        type: "error",
        text: err instanceof ApiError ? err.message : "Password update failed",
      });
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-crimson-soft text-crimson">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="font-heading text-lg font-bold text-ink">
              Admin Account
            </h2>
            <p className="text-xs text-muted">Active session details</p>
          </div>
        </div>

        <dl className="mt-5 space-y-3 text-sm">
          <div className="rounded-xl border border-border bg-canvas/60 px-4 py-3">
            <dt className="text-xs font-medium text-muted">Email</dt>
            <dd className="mt-0.5 font-semibold text-ink">{admin.email}</dd>
          </div>
          <div className="rounded-xl border border-border bg-canvas/60 px-4 py-3">
            <dt className="text-xs font-medium text-muted">Last Login</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {admin.lastLoginAt
                ? new Date(admin.lastLoginAt).toLocaleString()
                : "First session"}
            </dd>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-border bg-canvas/60 px-4 py-3">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-crimson" />
              <span className="text-xs font-medium text-muted">Supabase DB</span>
            </div>
            <span className="text-xs font-semibold text-accent">
              {health ? `${health.status.toUpperCase()} · ${health.database}` : "Checking..."}
            </span>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-7">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ochre-soft text-ochre">
            <KeyRound className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="font-heading text-lg font-bold text-ink">
              Rotate Password
            </h2>
            <p className="text-xs text-muted">
              Minimum 12 characters. Revokes all active sessions on update.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
          {passwordStatus && (
            <div
              className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                passwordStatus.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-rose-200 bg-rose-50 text-rose-900"
              }`}
            >
              {passwordStatus.type === "success" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{passwordStatus.text}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="current-password"
              className="block text-xs font-semibold text-ink uppercase"
            >
              Current Password
            </label>
            <input
              id="current-password"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-crimson focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="next-password"
                className="block text-xs font-semibold text-ink uppercase"
              >
                New Password (12+ chars)
              </label>
              <input
                id="next-password"
                type="password"
                required
                minLength={12}
                maxLength={128}
                value={nextPassword}
                onChange={(e) => setNextPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-crimson focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="block text-xs font-semibold text-ink uppercase"
              >
                Confirm New Password
              </label>
              <input
                id="confirm-password"
                type="password"
                required
                minLength={12}
                maxLength={128}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-crimson focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={updatingPassword}
            className="rounded-xl bg-crimson px-5 py-2.5 text-xs font-semibold text-surface transition hover:bg-crimson-dark disabled:opacity-60"
          >
            {updatingPassword ? "Updating..." : "Update Password"}
          </button>
        </form>
      </section>
    </div>
  );
}
