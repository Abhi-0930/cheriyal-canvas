"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Lock, Mail } from "lucide-react";
import {
  BotanicalCorner,
  CheriyalLogo,
  LotusDivider,
} from "@/components/CheriyalMotif";
import { ApiError } from "@/lib/api";
import { loginAdmin } from "@/lib/admin-api";

const ALLOWED_REDIRECT_PATHS = [
  "/dashboard",
  "/products",
  "/orders",
  "/customers",
  "/website",
  "/reports",
  "/settings",
  "/audit-logs",
  "/security",
] as const;

function getSafeRedirectTarget(rawNext: string | null): string {
  if (
    !rawNext ||
    !rawNext.startsWith("/") ||
    rawNext.startsWith("//") ||
    rawNext.includes("\\")
  ) {
    return "/dashboard";
  }
  const pathname = rawNext.split(/[?#]/, 1)[0];
  const isAllowed = ALLOWED_REDIRECT_PATHS.some(
    (allowed) => pathname === allowed || pathname.startsWith(`${allowed}/`)
  );
  return isAllowed ? rawNext : "/dashboard";
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      await loginAdmin(email, password);
      const target = getSafeRedirectTarget(searchParams.get("next"));
      router.replace(target);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Unable to reach the Cheriyal API. Ensure backend is running.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-7 space-y-4">
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-left text-xs text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="relative">
        <Mail
          className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          id="admin-email"
          type="email"
          required
          autoComplete="email"
          aria-label="Admin email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          className="w-full rounded-xl border border-border bg-canvas/65 py-3 pr-4 pl-11 text-sm text-ink placeholder:text-muted/75 transition focus:border-crimson focus:bg-surface focus:ring-2 focus:ring-crimson/15 focus:outline-none"
        />
      </div>

      <div className="relative">
        <Lock
          className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          id="admin-password"
          type={showPassword ? "text" : "password"}
          required
          autoComplete="current-password"
          aria-label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          className="w-full rounded-xl border border-border bg-canvas/65 py-3 pr-11 pl-11 text-sm text-ink placeholder:text-muted/75 transition focus:border-crimson focus:bg-surface focus:ring-2 focus:ring-crimson/15 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          className="absolute inset-y-0 right-0 flex items-center px-4 text-muted transition hover:text-ink"
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          {showPassword ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
        </button>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="mt-2 w-full rounded-full bg-crimson px-6 py-3 text-sm font-semibold text-surface shadow-sm transition hover:bg-crimson-dark disabled:cursor-not-allowed disabled:opacity-65"
      >
        {submitting ? "Signing in..." : "Log In"}
      </button>
    </form>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-canvas">
      {/* Subtle decorative botanical accents without side illustration */}
      <BotanicalCorner className="pointer-events-none absolute top-0 left-0 h-28 w-36 opacity-55 sm:h-36 sm:w-44" />
      <BotanicalCorner
        flip
        className="pointer-events-none absolute top-0 right-0 h-28 w-36 opacity-55 sm:h-36 sm:w-44"
      />

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-border bg-surface/95 px-7 pt-9 pb-8 text-center shadow-[0_20px_50px_rgba(59,33,24,0.08)] sm:px-10 sm:pt-10 sm:pb-10">
          <div className="flex justify-center">
            <CheriyalLogo size={72} className="h-18 w-18" priority />
          </div>

          <h1 className="mt-3 font-heading text-3xl font-bold tracking-wide text-ink uppercase">
            Cheriyal Canvas
          </h1>
          <p className="mt-1 text-xs font-medium text-muted">
            Cheriyal Paintings &amp; Traditional Masks
          </p>

          <LotusDivider />

          <h2 className="font-heading text-2xl font-bold text-crimson">
            Welcome Back
          </h2>

          <Suspense
            fallback={
              <div className="mt-7 h-44 animate-pulse rounded-2xl bg-parchment/60" />
            }
          >
            <LoginForm />
          </Suspense>

          <BotanicalCorner className="pointer-events-none absolute -bottom-2 -left-2 h-16 w-20 opacity-45" />
          <BotanicalCorner
            flip
            className="pointer-events-none absolute -right-2 -bottom-2 h-16 w-20 opacity-45"
          />
        </div>
      </main>

      <div className="h-3 w-full bg-accent" />
    </div>
  );
}
